import type {
	ClientOptions,
	ClientSocket,
	SubscriptionHandlers,
	WsClient,
	WsStatus,
} from "./client.ts";
import { SOCKET_PATH } from "./path.ts";
import type { ChannelDef, ClientFrame, MessageSchemas } from "./protocol.ts";
import { AUTHORITY_LOST, serverFrameSchema } from "./protocol.ts";

interface Observer {
	status(state: WsStatus): void;
	lost(): void;
	onChange(restart: () => void): () => void;
}

interface LiveSubscription {
	def: ChannelDef;
	handlers: SubscriptionHandlers<MessageSchemas>;
}

const OPEN = 1;
const BACKOFF_BASE_MS = 250;
const BACKOFF_CAP_MS = 5000;
const CONNECT_TIMEOUT_MS = 4000;
const MIN_UPTIME_MS = 5000;
const PING_TIMEOUT_MS = 2000;
const QUIET_MS = 10_000;
const QUIET_PING_TIMEOUT_MS = 10_000;
const SEND_QUEUE_MAX = 100;

function defaultUrl(): string {
	const loc = (globalThis as { location?: { protocol: string; host: string } })
		.location;
	if (!loc) {
		throw new Error("ws client: no url given and no browser location");
	}
	return `${loc.protocol === "https:" ? "wss" : "ws"}://${loc.host}${SOCKET_PATH}`;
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

export function transport(
	options: ClientOptions,
	observer?: Observer,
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

	function notify(status: WsStatus): void {
		observer?.status(status);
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
			if (ended) observer?.lost();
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

	const stopCaller = observer?.onChange(() => {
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

	return {
		destination: url,
		installation,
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
			stopCaller?.();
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
