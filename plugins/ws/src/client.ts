import type { z } from "zod";
import type { ChannelDef, MessageSchemas } from "./protocol.ts";
import { transport } from "./transport.ts";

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

export interface WsClient {
	subscribe<S extends MessageSchemas, C extends MessageSchemas>(
		def: ChannelDef<S, C>,
		handlers: SubscriptionHandlers<S>,
	): Subscription<C>;
	reconnect(): void;
	close(): void;
	readonly destination: string;
	readonly installation: string | undefined;
}

export interface ClientOptions {
	url?: string;
	headers?: Record<string, string>;
	/** Opens the socket in place of `new WebSocket(url)`, for a page that reaches its server through another process. It is called again for each new connection. */
	open?: (url: string) => ClientSocket;
	/** Whose server this is where the app speaks to several at once, by the name `createApi` was given: losing it holds only its writes, and its caller's end touches only its answers. */
	installation?: string;
}

/** Open a reconnecting channel client without a query cache. */
export function createWsClient(options: ClientOptions = {}): WsClient {
	return transport(options);
}
