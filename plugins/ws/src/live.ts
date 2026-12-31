import type { Reach } from "@slotform/query/acts";
import { callerLost, onCallerChange } from "@slotform/query/caller";
import { read } from "@slotform/query/read";
import type { Query } from "@slotform/ui-core/read";
import { createStore } from "@slotform/ui-core/store";
import type { QueryClient } from "@tanstack/react-query";
import type { z } from "zod";
import type { ClientOptions, WsClient, WsStatus } from "./client.ts";
import type { ChannelDef, MessageSchemas } from "./protocol.ts";
import { transport } from "./transport.ts";

const PAUSE_AFTER = 2000;

export interface Connection {
	state: "connecting" | "open" | "lost";
	answered: string | undefined;
}

/** Follow connection health and caller changes on the installation that owns these queries. */
export function createLiveClient(
	options: ClientOptions = {},
): WsClient & { readonly connection: Query<Connection> } {
	const current = createStore<WsStatus | undefined>(undefined);
	let answered: string | undefined;
	const { installation } = options;
	const client = transport(options, {
		status(status) {
			if (current.get() === "open" && status !== "open")
				answered = new Date().toISOString();
			current.set(status);
		},
		lost: () => callerLost(installation),
		onChange: (restart) =>
			onCallerChange((whose) => {
				if (whose === installation) restart();
			}),
	});
	const url = client.destination;
	const reach: Reach = (data) =>
		typeof data === "object" &&
		data !== null &&
		"state" in data &&
		data.state === "lost";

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

	return { ...client, connection };
}

const socketKey = (installation: string | undefined, url: string) => [
	"ws",
	installation ?? null,
	url,
];

export type Fold<S extends MessageSchemas, T> = {
	[K in keyof S]?: (
		value: T | undefined,
		payload: z.output<S[K]>,
		ctx: { client: QueryClient },
	) => T | undefined;
};

/** Fold channel messages into a live read scoped to the client's destination and installation. */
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
