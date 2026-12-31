import { subscribe, unsubscribe } from "node:diagnostics_channel";
import { AUTHORITY_LOST_CHANNEL } from "@slotform/api/wire";
import type { HttpUpgrade, ServiceHttp } from "@slotform/node/server";
import { WebSocketServer } from "ws";
import { z } from "zod";
import { createWsHub, type WsHub } from "./hub.ts";
import { socketOptions } from "./options.ts";
import { SOCKET_PATH } from "./path.ts";

export type {
	ChannelConnection,
	ChannelHandle,
	ChannelHandlers,
	WsHub,
} from "./hub.ts";

const authorityLossSchema = z.discriminatedUnion("kind", [
	z.object({
		kind: z.literal("session"),
		sessionId: z.string(),
		userId: z.string(),
	}),
	z.object({
		kind: z.literal("grant"),
		grantRevision: z.string(),
		userId: z.string(),
	}),
	z.object({
		kind: z.literal("membership"),
		userId: z.string(),
		organizationId: z.string(),
	}),
	z.object({ kind: z.literal("account"), userId: z.string() }),
]);

const hubs = new WeakMap<ServiceHttp, WsHub>();

/** Get the channel hub for this service's HTTP listener group. */
export function sockets(http: ServiceHttp): WsHub {
	const hub = hubs.get(http);
	if (!hub)
		throw new Error(
			"No channels on this server. Configure ws() alongside node().",
		);
	return hub;
}

/** Pass this to serveHttp as upgrade when starting a Node server by hand. */
export function socketUpgrade(
	options: z.input<typeof socketOptions> = {},
): HttpUpgrade {
	const { frame } = socketOptions.parse(options);
	return (http, log) => {
		const { hub, connectionHandlers, startSweep } = createWsHub(log);
		const server = new WebSocketServer({ noServer: true, maxPayload: frame });
		const onAuthorityLost = (message: unknown) => {
			const loss = authorityLossSchema.safeParse(message);
			if (loss.success) hub.retire(loss.data);
		};
		return {
			path: SOCKET_PATH,
			server,
			connectionHandlers,
			start(defer) {
				hubs.set(http, hub);
				defer("socket hub", () => {
					hubs.delete(http);
				});
				subscribe(AUTHORITY_LOST_CHANNEL, onAuthorityLost);
				defer("authority channel", () => {
					unsubscribe(AUTHORITY_LOST_CHANNEL, onAuthorityLost);
				});
				defer("socket sweep", startSweep());
			},
			close() {
				for (const socket of server.clients) socket.terminate();
			},
		};
	};
}
