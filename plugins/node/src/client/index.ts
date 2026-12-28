import type { Reach } from "@slotform/query/acts";
import { callerLost, onCallerChange } from "@slotform/query/caller";
import { read } from "@slotform/query/read";
import type { Query } from "@slotform/ui-core/read";
import { createStore } from "@slotform/ui-core/store";
import type { z } from "zod";
import type { ChannelDef, ClientFrame, MessageSchemas } from "../ws/index.ts";
import { AUTHORITY_LOST, serverFrameSchema } from "../ws/index.ts";

import { socketKey } from "./key.ts";

export const PAUSE_AFTER = 2000;

export type WsStatus = "connecting" | "open" | "closed";

export interface SubscriptionHandlers<S extends MessageSchemas> {
	onMessage: {
		[K in keyof S]?: (payload: z.output<S[K]>) => void;
	};
	onStatus?(status: WsStatus): void;
}

export interface Subscription<C extends MessageSchemas> {
	send<K extends keyof C & string>(type: K, payload: z.input<C[K]>): void;
	unsubscribe(): void;
}

/** What the client uses of a socket. A `WebSocket` is one. */
export interface ClientSocket {
	readonly readyState: number;
	send(text: string): void;
	close(): void;
	addEventListener(type: "open", listener: () => void): void;
	addEventListener(
		type: "message",
		listener: (event: { data: unknown }) => void,
	): void;
	addEventListener(
		type: "close",
		listener: (event: { code: number }) => void,
	): void;
}

export interface Connection {
	state: "connecting" | "open" | "lost";
	answered: string | undefined;
}

export interface WsClient {
	subscribe<S extends MessageSchemas, C extends MessageSchemas>(
		def: ChannelDef<S, C>,
		handlers: SubscriptionHandlers<S>,
	): Subscription<C>;
	reconnect(): void;
	close(): void;
	readonly destination: string;
	readonly installation: string | undefined;
	readonly connection: Query<Connection>;
}

interface LiveSubscription {
	def: ChannelDef;
	handlers: SubscriptionHandlers<MessageSchemas>;
}

const OPEN = 1;
const BACKOFF_BASE_MS = 250;
const BACKOFF_CAP_MS = 5000;
export const CONNECT_TIMEOUT_MS = 4000;
export const MIN_UPTIME_MS = 5000;
export const PING_TIMEOUT_MS = 2000;
export const QUIET_MS = 10_000;
export const QUIET_PING_TIMEOUT_MS = 10_000;
export const SEND_QUEUE_MAX = 100;

function defaultUrl(): string {
	const loc = (globalThis as { location?: { protocol: string; host: string } })
		.location;
	if (!loc) {
		throw new Error("ws client: no url given and no browser location");
	}
	return `${loc.protocol === "https:" ? "wss" : "ws"}://${loc.host}/ws`;
}

function openWebSocket(
	url: string,
	headers: Record<string, string> | undefined,
): WebSocket {
	if (!headers) return new WebSocket(url);
	return new (
		WebSocket as unknown as new (
			url: string,
			init: { headers: Record<string, string> },
		) => WebSocket
	)(url, { headers });
}

export function createWsClient(
	options: {
		url?: string;
		headers?: Record<string, string>;
		/** Opens the socket in place of `new WebSocket(url)`, for a page that reaches its server through another process. It is called again for each new connection. */
		open?: (url: string) => ClientSocket;
		/** Whose server this is where the app speaks to several at once, by the name `createApi` was given: losing it holds only its writes, and its caller's end touches only its answers. */
		installation?: string;
	} = {},
): WsClient {
	const url = options.url ?? defaultUrl();
	const {
		installation,
		open = (at: string) => openWebSocket(at, options.headers),
	} = options;

	const subscriptions = new Set<LiveSubscription>();
	let socket: ClientSocket | null = null;
	let closed = false;
	let attempt = 0;
	let ended = false;
	let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
	let connectTimer: ReturnType<typeof setTimeout> | undefined;
	let uptimeTimer: ReturnType<typeof setTimeout> | undefined;
	let pingTimer: ReturnType<typeof setTimeout> | undefined;
	let quietTimer: ReturnType<typeof setTimeout> | undefined;
	const queue: Array<{ ch: string | null; text: string }> = [];
	const current = createStore<WsStatus | undefined>(undefined);
	let answered: string | undefined;

	function notify(status: WsStatus): void {
		if (current.get() === "open" && status !== "open") {
			answered = new Date().toISOString();
		}
		current.set(status);
		for (const sub of subscriptions) {
			sub.handlers.onStatus?.(status);
		}
	}

	function sendFrame(frame: ClientFrame): void {
		if (closed) throw new Error("ws client: closed");
		const text = JSON.stringify(frame);
		if (socket && socket.readyState === OPEN) {
			socket.send(text);
			return;
		}
		queue.push({ ch: "ch" in frame ? frame.ch : null, text });
		if (queue.length > SEND_QUEUE_MAX) queue.shift();
	}

	function dispatch(raw: unknown): void {
		if (typeof raw !== "string") return;
		let parsed: unknown;
		try {
			parsed = JSON.parse(raw);
		} catch {
			console.error("ws client: dropped non-JSON frame");
			return;
		}
		const frame = serverFrameSchema.safeParse(parsed);
		if (!frame.success) {
			console.error("ws client: dropped malformed frame");
			return;
		}
		if (frame.data.t === "pong") return;
		for (const sub of subscriptions) {
			if (sub.def.name !== frame.data.ch) continue;
			const schema = sub.def.server[frame.data.type];
			const handler = sub.handlers.onMessage[frame.data.type];
			if (!schema || !handler) continue;
			const payload = schema.safeParse(frame.data.payload);
			if (!payload.success) {
				console.error(
					`ws client: dropped invalid "${frame.data.type}" payload on ${frame.data.ch}`,
				);
				return;
			}
			handler(payload.data);
		}
	}

	const channelsOf = () => new Set([...subscriptions].map((s) => s.def.name));

	function connect(): void {
		if (closed) return;
		watchPage();
		ended = false;
		notify("connecting");
		const ws: ClientSocket = open(url);
		socket = ws;
		connectTimer = setTimeout(lose, CONNECT_TIMEOUT_MS);
		ws.addEventListener("open", () => {
			if (socket !== ws) return;
			clearTimeout(connectTimer);
			uptimeTimer = setTimeout(() => {
				attempt = 0;
			}, MIN_UPTIME_MS);
			for (const ch of channelsOf()) {
				ws.send(JSON.stringify({ t: "sub", ch }));
			}
			for (const { text } of queue.splice(0)) ws.send(text);
			heard();
			notify("open");
		});
		ws.addEventListener("message", (event) => {
			if (socket !== ws) return;
			clearTimeout(pingTimer);
			pingTimer = undefined;
			heard();
			dispatch(event.data);
		});
		ws.addEventListener("close", (event) => {
			if (socket !== ws) return;
			ended = event.code === AUTHORITY_LOST.code;
			lose();
			if (ended) callerLost(installation);
		});
	}

	function retire(): void {
		clearTimeout(connectTimer);
		clearTimeout(uptimeTimer);
		clearTimeout(pingTimer);
		pingTimer = undefined;
		clearTimeout(quietTimer);
		const old = socket;
		socket = null;
		old?.close();
	}

	function lose(): void {
		retire();
		notify("closed");
		scheduleReconnect();
	}

	function probe(patience: number): void {
		if (!socket || socket.readyState !== OPEN || pingTimer) return;
		socket.send(JSON.stringify({ t: "ping" } satisfies ClientFrame));
		pingTimer = setTimeout(lose, patience);
	}

	function heard(): void {
		clearTimeout(quietTimer);
		quietTimer = setTimeout(() => {
			if (page.document?.visibilityState !== "hidden")
				probe(QUIET_PING_TIMEOUT_MS);
		}, QUIET_MS);
	}

	function wake(): void {
		if (socket) probe(PING_TIMEOUT_MS);
		else if (reconnectTimer) reconnect();
	}

	const page = globalThis as {
		addEventListener?: (type: string, listener: () => void) => void;
		removeEventListener?: (type: string, listener: () => void) => void;
		document?: { visibilityState: string } & Pick<
			EventTarget,
			"addEventListener" | "removeEventListener"
		>;
	};
	const onVisible = () => {
		if (page.document?.visibilityState === "visible") wake();
	};
	let watching = false;
	function watchPage(): void {
		if (watching) return;
		watching = true;
		page.addEventListener?.("online", wake);
		page.document?.addEventListener("visibilitychange", onVisible);
	}

	function scheduleReconnect(): void {
		if (closed || ended || reconnectTimer) return;
		const delay =
			Math.random() * Math.min(BACKOFF_BASE_MS * 2 ** attempt, BACKOFF_CAP_MS);
		attempt += 1;
		reconnectTimer = setTimeout(() => {
			reconnectTimer = null;
			connect();
		}, delay);
	}

	function reconnect(): void {
		if (closed || socket?.readyState === OPEN) return;
		if (reconnectTimer) {
			clearTimeout(reconnectTimer);
			reconnectTimer = null;
		}
		retire();
		attempt = 0;
		connect();
	}

	const stopCaller = onCallerChange((whose) => {
		if (whose !== installation) return;
		queue.length = 0;
		if (closed || (!socket && !reconnectTimer && !ended)) return;
		if (reconnectTimer) {
			clearTimeout(reconnectTimer);
			reconnectTimer = null;
		}
		retire();
		attempt = 0;
		connect();
	});

	const reach: Reach = (data) => (data as Connection).state === "lost";

	const connection = read<Connection>(
		{
			queryKey: [...socketKey(installation, url), "connection"],
			queryFn: ({ client, signal, queryKey }) =>
				new Promise<Connection>((settle) => {
					let timer: ReturnType<typeof setTimeout> | undefined;
					const write = (state: Connection["state"]) =>
						client.setQueryData<Connection>(queryKey, { state, answered });
					const watch = () => {
						const status = current.get();
						if (status === undefined) return;
						if (status === "open") {
							clearTimeout(timer);
							timer = undefined;
							write("open");
							return;
						}
						if (client.getQueryData<Connection>(queryKey)?.state !== "lost") {
							write("connecting");
						}
						timer ??= setTimeout(() => write("lost"), PAUSE_AFTER);
					};
					if (current.get() === undefined) write("connecting");
					else watch();
					const unwatch = current.subscribe(watch);
					signal.addEventListener("abort", () => {
						clearTimeout(timer);
						unwatch();
						settle(client.getQueryData<Connection>(queryKey) as Connection);
					});
				}),
			staleTime: Number.POSITIVE_INFINITY,
			refetchOnMount: "always",
			retry: false,
			networkMode: "always",
			gcTime: Number.POSITIVE_INFINITY,
			meta: { reach, installation },
		},
		{ kind: "stream" },
	);

	return {
		destination: url,
		installation,
		connection,
		subscribe(def, handlers) {
			const live: LiveSubscription = {
				def: def as ChannelDef,
				handlers: handlers as SubscriptionHandlers<MessageSchemas>,
			};
			const first = !channelsOf().has(def.name);
			subscriptions.add(live);
			if (socket && socket.readyState === OPEN) {
				if (first) sendFrame({ t: "sub", ch: def.name });
				handlers.onStatus?.("open");
			} else if (!socket && !reconnectTimer && !closed) {
				connect();
			} else {
				handlers.onStatus?.(closed ? "closed" : "connecting");
			}
			return {
				send(type, payload) {
					const schema = def.client[type];
					if (!schema) {
						throw new Error(
							`ws client: unknown client message type "${String(type)}" on ${def.name}`,
						);
					}
					sendFrame({
						t: "msg",
						ch: def.name,
						type,
						payload: schema.parse(payload),
					});
				},
				unsubscribe() {
					if (!subscriptions.delete(live)) return;
					if (channelsOf().has(def.name)) return;
					for (let i = queue.length - 1; i >= 0; i--) {
						if (queue[i]?.ch === def.name) queue.splice(i, 1);
					}
					if (socket && socket.readyState === OPEN) {
						sendFrame({ t: "unsub", ch: def.name });
					}
				},
			};
		},
		reconnect,
		close() {
			closed = true;
			stopCaller();
			page.removeEventListener?.("online", wake);
			page.document?.removeEventListener("visibilitychange", onVisible);
			clearTimeout(connectTimer);
			clearTimeout(uptimeTimer);
			clearTimeout(pingTimer);
			clearTimeout(quietTimer);
			if (reconnectTimer) {
				clearTimeout(reconnectTimer);
				reconnectTimer = null;
			}
			queue.length = 0;
			socket?.close();
			socket = null;
			notify("closed");
		},
	};
}
