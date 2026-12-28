import { read } from "@slotform/query/read";
import type { Query } from "@slotform/ui-core/read";
import type { QueryClient } from "@tanstack/react-query";
import type { z } from "zod";
import { PAUSE_AFTER, type WsClient } from "../client/index.ts";
import { socketKey } from "../client/key.ts";
import type { ChannelDef, MessageSchemas } from "../ws/index.ts";

export type Fold<S extends MessageSchemas, T> = {
	[K in keyof S]?: (
		value: T | undefined,
		payload: z.output<S[K]>,
		ctx: { client: QueryClient },
	) => T | undefined;
};

export function channelRead<
	S extends MessageSchemas,
	C extends MessageSchemas,
	T,
>(ws: WsClient, def: ChannelDef<S, C>, fold: Fold<S, T>): Query<T> {
	return read<T>(
		{
			queryKey: [
				...socketKey(ws.installation, ws.destination),
				"channel",
				def.name,
			],
			queryFn: ({ client, signal, queryKey }) =>
				new Promise<T>((settle, fail) => {
					const query = () =>
						client.getQueryCache().find({ queryKey, exact: true });
					let timer: ReturnType<typeof setTimeout> | undefined;
					const onMessage: Record<string, (payload: never) => void> = {};
					for (const [type, handler] of Object.entries(
						fold as Record<string, NonNullable<Fold<S, T>[string]>>,
					)) {
						onMessage[type] = (payload) => {
							try {
								const next = handler(
									client.getQueryData<T>(queryKey),
									payload,
									{ client },
								);
								client.setQueryData(queryKey, next);
							} catch (error) {
								end();
								fail(error);
							}
						};
					}

					ws.reconnect();
					const sub = ws.subscribe(def, {
						onMessage: onMessage as never,
						onStatus(status) {
							if (status === "open") {
								clearTimeout(timer);
								timer = undefined;
								if (query()?.state.fetchStatus === "paused") {
									query()?.setState({ fetchStatus: "fetching" });
								}
								return;
							}
							timer ??= setTimeout(
								() => query()?.setState({ fetchStatus: "paused" }),
								PAUSE_AFTER,
							);
						},
					});
					function end(): void {
						clearTimeout(timer);
						signal.removeEventListener("abort", onAbort);
						sub.unsubscribe();
					}
					function onAbort(): void {
						end();
						settle(client.getQueryData<T>(queryKey) as T);
					}
					signal.addEventListener("abort", onAbort);
				}),
			staleTime: Number.POSITIVE_INFINITY,
			refetchOnMount: "always",
			retry: false,
			meta: { installation: ws.installation },
		},
		{ kind: "stream" },
	);
}
