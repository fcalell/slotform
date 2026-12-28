import type { AuthorityLoss } from "@slotform/api/wire";
import type { z } from "zod";
import type {
	ChannelDef,
	ClientFrame,
	MessageSchemas,
	ServerFrame,
} from "../ws/index.ts";
import { AUTHORITY_LOST, clientFrameSchema } from "../ws/index.ts";
import type { ServiceLogger } from "./log.ts";

export interface HubSocket {
	send(data: string): void;
	close(code?: number, reason?: string): void;
	readyState: number;
	raw?: unknown;
}

interface RawSocket {
	bufferedAmount: number;
	terminate(): void;
	ping(): void;
	on(event: "pong", listener: () => void): void;
}

function rawOf(socket: HubSocket): RawSocket {
	if (!socket.raw) throw new Error("ws: socket has no raw ws socket");
	return socket.raw as RawSocket;
}

/** How often every held connection is pinged and its credentials are read again. */
export const SWEEP_MS = 30_000;

const UNREAD_SWEEPS = 2;

export const MAX_BUFFERED_BYTES = 4 * 1024 * 1024;

const OPEN = 1;

const PONG = JSON.stringify({ t: "pong" } satisfies ServerFrame);

export interface ConnectionSession {
	user: Record<string, unknown>;
	session: Record<string, unknown>;
}

export interface HubCaller {
	session: ConnectionSession | null;
	recheck: (() => Promise<ConnectionSession | null>) | null;
}

export interface ChannelConnection<S extends MessageSchemas> {
	id: string;
	readonly session: ConnectionSession | null;
	send<K extends keyof S & string>(type: K, payload: z.input<S[K]>): void;
}

export interface ChannelHandlers<
	S extends MessageSchemas,
	C extends MessageSchemas,
> {
	/** The application's decision on a join, read before the connection joins: false leaves it outside, so it receives nothing and its messages on the channel are dropped, exactly as for a channel it never asked for. */
	admit?(conn: ChannelConnection<S>): boolean | Promise<boolean>;
	/** The application's decision on each frame a joined connection would receive, read before it is sent: false sends nothing and leaves the connection outside the channel, as a refused join does. */
	receives?(conn: ChannelConnection<S>): boolean;
	onSubscribe?(conn: ChannelConnection<S>): void | Promise<void>;
	onUnsubscribe?(conn: ChannelConnection<S>): void | Promise<void>;
	onMessage?: {
		[K in keyof C]?: (
			payload: z.output<C[K]>,
			conn: ChannelConnection<S>,
		) => void | Promise<void>;
	};
}

export interface ChannelHandle<S extends MessageSchemas> {
	broadcast<K extends keyof S & string>(type: K, payload: z.input<S[K]>): void;
}

export interface WsHub {
	channel<S extends MessageSchemas, C extends MessageSchemas>(
		def: ChannelDef<S, C>,
		handlers?: ChannelHandlers<S, C>,
	): ChannelHandle<S>;
	retire(loss: AuthorityLoss): void;
}

interface Membership {
	ready: Promise<void>;
	leaving: Promise<void> | null;
}
interface RegisteredChannel {
	def: ChannelDef;
	handlers: ChannelHandlers<MessageSchemas, MessageSchemas>;
	sockets: Map<HubSocket, Membership>;
}

interface WsHubInternal {
	hub: WsHub;
	startSweep(): () => void;
	connectionHandlers(caller: HubCaller): {
		onOpen(event: unknown, ws: HubSocket): void;
		onMessage(event: { data: unknown }, ws: HubSocket): void;
		onClose(event: unknown, ws: HubSocket): void;
		onError(event: unknown, ws: HubSocket): void;
	};
}

function expired(session: ConnectionSession): boolean {
	const at = session.session.expiresAt;
	if (typeof at !== "string" && !(at instanceof Date)) return false;
	return new Date(at).getTime() <= Date.now();
}

function affects(loss: AuthorityLoss, caller: ConnectionSession): boolean {
	const { user, session } = caller;
	switch (loss.kind) {
		case "account":
			return user.id === loss.userId;
		case "session":
			return session.id === loss.sessionId;
		case "grant":
			return session.id === loss.grantRevision;
		case "membership":
			return (
				user.id === loss.userId &&
				session.activeOrganizationId === loss.organizationId
			);
	}
}

export function createWsHub(log: ServiceLogger): WsHubInternal {
	const channels = new Map<string, RegisteredChannel>();
	const open = new Map<HubSocket, HubCaller>();
	const ids = new WeakMap<HubSocket, string>();
	const tails = new WeakMap<HubSocket, Promise<void>>();
	const alive = new WeakSet<HubSocket>();
	let nextId = 0;
	function idOf(socket: HubSocket): string {
		let id = ids.get(socket);
		if (id === undefined) {
			nextId += 1;
			id = `c${nextId}`;
			ids.set(socket, id);
		}
		return id;
	}

	function current(socket: HubSocket): boolean {
		const caller = open.get(socket);
		if (!caller) return false;
		if (!caller.session || !expired(caller.session)) return true;
		end(socket);
		return false;
	}

	function end(socket: HubSocket): void {
		if (!open.has(socket)) return;
		dropSocket(socket);
		if (socket.readyState !== OPEN) return;
		if (rawOf(socket).bufferedAmount > 0) rawOf(socket).terminate();
		else socket.close(AUTHORITY_LOST.code, AUTHORITY_LOST.reason);
	}

	function cut(socket: HubSocket): void {
		dropSocket(socket);
		rawOf(socket).terminate();
	}

	async function stillAuthorized(socket: HubSocket): Promise<boolean> {
		const caller = open.get(socket);
		if (!caller) return false;
		if (!caller.recheck || !caller.session) return true;
		const fresh = await caller.recheck();
		if (
			!fresh ||
			fresh.session.id !== caller.session.session.id ||
			!open.has(socket)
		) {
			end(socket);
			return false;
		}
		caller.session = fresh;
		return current(socket);
	}

	function deliver(socket: HubSocket, frame: string): void {
		if (!current(socket)) return;
		if (rawOf(socket).bufferedAmount > MAX_BUFFERED_BYTES) {
			rawOf(socket).terminate();
			return;
		}
		socket.send(frame);
	}

	function frameFor(ch: string, type: string, payload: unknown): string {
		const frame: ServerFrame = { t: "msg", ch, type, payload };
		return JSON.stringify(frame);
	}

	function connectionFor(
		registered: RegisteredChannel,
		socket: HubSocket,
		caller: HubCaller,
		member: Membership,
	): ChannelConnection<MessageSchemas> {
		return {
			id: idOf(socket),
			get session() {
				return caller.session;
			},
			send(type, payload) {
				if (registered.sockets.get(socket) !== member || member.leaving) return;
				const schema = registered.def.server[type];
				if (!schema) {
					throw new Error(
						`ws channel ${registered.def.name}: unknown server message type "${String(type)}"`,
					);
				}
				deliverOn(
					registered,
					socket,
					frameFor(registered.def.name, type, schema.parse(payload)),
				);
			},
		};
	}

	function deliverOn(
		registered: RegisteredChannel,
		socket: HubSocket,
		frame: string,
	): void {
		const caller = open.get(socket);
		const member = registered.sockets.get(socket);
		if (!caller || !member || member.leaving) return;
		const { receives } = registered.handlers;
		if (receives) {
			try {
				if (!receives(connectionFor(registered, socket, caller, member))) {
					void unsubscribe(registered, socket, caller);
					return;
				}
			} catch (error) {
				void unsubscribe(registered, socket, caller);
				throw error;
			}
		}
		deliver(socket, frame);
	}

	const hub: WsHub = {
		channel(def, handlers = {}) {
			if (channels.has(def.name)) {
				throw new Error(`ws channel ${def.name}: already registered`);
			}
			const registered: RegisteredChannel = {
				def: def as ChannelDef,
				handlers: handlers as ChannelHandlers<MessageSchemas, MessageSchemas>,
				sockets: new Map(),
			};
			channels.set(def.name, registered);
			return {
				broadcast(type, payload) {
					const schema = def.server[type];
					if (!schema) {
						throw new Error(
							`ws channel ${def.name}: unknown server message type "${String(type)}"`,
						);
					}
					const frame = frameFor(def.name, type, schema.parse(payload));
					for (const socket of [...registered.sockets.keys()]) {
						if (socket.readyState === OPEN)
							deliverOn(registered, socket, frame);
					}
				},
			};
		},
		retire(loss) {
			for (const [socket, caller] of open) {
				if (caller.session && affects(loss, caller.session)) end(socket);
			}
		},
	};

	function unsubscribe(
		registered: RegisteredChannel,
		socket: HubSocket,
		caller: HubCaller,
	): Promise<void> | undefined {
		const member = registered.sockets.get(socket);
		if (!member) return;
		member.leaving ??= member.ready.then(async () => {
			try {
				await registered.handlers.onUnsubscribe?.(
					connectionFor(registered, socket, caller, member),
				);
			} catch (error) {
				log.error(
					`ws channel ${registered.def.name}: onUnsubscribe failed: ${String(error)}`,
				);
			} finally {
				registered.sockets.delete(socket);
			}
		});
		return member.leaving;
	}

	function dropSocket(socket: HubSocket): void {
		const caller = open.get(socket);
		if (!caller) return;
		open.delete(socket);
		for (const registered of channels.values()) {
			void unsubscribe(registered, socket, caller);
		}
	}

	function parseFrame(raw: unknown): ClientFrame | null {
		if (typeof raw !== "string") return null;
		let parsed: unknown;
		try {
			parsed = JSON.parse(raw);
		} catch {
			log.error("ws: dropped non-JSON frame");
			return null;
		}
		const frame = clientFrameSchema.safeParse(parsed);
		if (!frame.success) {
			log.error("ws: dropped malformed frame");
			return null;
		}
		return frame.data;
	}

	async function handleFrame(
		frame: Exclude<ClientFrame, { t: "ping" }>,
		socket: HubSocket,
		caller: HubCaller,
	): Promise<void> {
		if (!current(socket)) return;
		const registered = channels.get(frame.ch);
		if (!registered) {
			log.error(`ws: dropped frame for unknown channel "${frame.ch}"`);
			return;
		}
		if (frame.t === "sub") {
			const previous = registered.sockets.get(socket);
			if (previous) {
				if (!previous.leaving) return;
				await previous.leaving;
				if (!current(socket)) return;
			}
			try {
				if (!(await stillAuthorized(socket))) return;
			} catch (error) {
				cut(socket);
				throw error;
			}
			const { promise, resolve } = Promise.withResolvers<void>();
			const member: Membership = { ready: promise, leaving: null };
			const conn = connectionFor(registered, socket, caller, member);
			if (registered.handlers.admit && !(await registered.handlers.admit(conn)))
				return;
			if (!current(socket)) return;
			registered.sockets.set(socket, member);
			try {
				await registered.handlers.onSubscribe?.(conn);
			} catch (error) {
				void unsubscribe(registered, socket, caller);
				throw error;
			} finally {
				resolve();
			}
			return;
		}
		if (frame.t === "unsub") return unsubscribe(registered, socket, caller);
		const member = registered.sockets.get(socket);
		if (!member || member.leaving) {
			log.error(
				`ws channel ${frame.ch}: dropped "${frame.type}" from a connection that has not joined`,
			);
			return;
		}
		const handler = registered.handlers.onMessage?.[frame.type];
		const schema = registered.def.client[frame.type];
		if (!handler || !schema) {
			log.error(
				`ws channel ${frame.ch}: dropped unknown client message type "${frame.type}"`,
			);
			return;
		}
		const payload = schema.safeParse(frame.payload);
		if (!payload.success) {
			log.error(
				`ws channel ${frame.ch}: dropped invalid "${frame.type}" payload`,
			);
			return;
		}
		await handler(
			payload.data,
			connectionFor(registered, socket, caller, member),
		);
	}

	const unread = new WeakMap<HubSocket, number>();
	let reading = false;

	async function readAgain(): Promise<void> {
		const held = [...open].filter(([, { recheck }]) => recheck !== null);
		for (const [socket] of held) {
			const sweeps = unread.get(socket) ?? 0;
			if (sweeps >= UNREAD_SWEEPS) cut(socket);
			else unread.set(socket, sweeps + 1);
		}
		if (reading) return;
		reading = true;
		for (const [socket] of held) {
			try {
				await stillAuthorized(socket);
				unread.delete(socket);
			} catch (error) {
				log.error(
					`ws: a connection's credentials could not be read again: ${String(error)}`,
				);
			}
		}
		reading = false;
	}

	return {
		hub,
		startSweep() {
			const timer = setInterval(() => {
				for (const socket of open.keys()) {
					if (alive.delete(socket)) rawOf(socket).ping();
					else rawOf(socket).terminate();
				}
				void readAgain();
			}, SWEEP_MS);
			timer.unref();
			return () => clearInterval(timer);
		},
		connectionHandlers: (caller) => ({
			onOpen(_event, ws) {
				open.set(ws, caller);
				alive.add(ws);
				rawOf(ws).on("pong", () => alive.add(ws));
			},
			onMessage(event, ws) {
				alive.add(ws);
				const frame = parseFrame(event.data);
				if (!frame) return;
				if (frame.t === "ping") {
					ws.send(PONG);
					return;
				}
				if (!current(ws)) return;
				const queued = (tails.get(ws) ?? Promise.resolve())
					.then(() => handleFrame(frame, ws, caller))
					.catch((error) => {
						log.error(`ws: handler failed: ${String(error)}`);
					});
				tails.set(ws, queued);
			},
			onClose(_event, ws) {
				dropSocket(ws);
			},
			onError(_event, ws) {
				dropSocket(ws);
			},
		}),
	};
}
