/// <reference path="./virtual.d.ts" />

import { SCHEMA } from "virtual:slotform-schema";
import type { AbilityTuple, MongoAbility } from "@casl/ability";
import { type ClientConfig, createClient } from "@slotform/api/client";
import {
	type ReadsMeta,
	readsMeet,
	recordsOf,
} from "@slotform/api/query-invalidation";
import {
	ability,
	composeAbility,
	orgRules,
	type PackedRulesLike,
	type RecordRules,
} from "@slotform/query/ability-client";
import {
	guardReach,
	heldAct,
	issues,
	mayHaveApplied,
	outcome,
	type Reach,
	refusal,
	refusalOf,
	retries,
	watchActs,
	whenReconciled,
} from "@slotform/query/acts";
import {
	type Api,
	apiOf,
	type Sent,
	type WritesMeta,
} from "@slotform/query/api";
import { retireOnCallerChange } from "@slotform/query/caller";
import { listenQueries } from "@slotform/query/listen";
import {
	ensurePages,
	extendWindow,
	forgetObserved,
	isStreamQuery,
	observedOptions,
	pagesOptionsOf,
	queryOptionsOf,
	retryOnce,
	watchUnheld,
} from "@slotform/query/read";
import {
	createCarries,
	createLanes,
	latestSend,
	resend,
	sendAnswer,
	sendRead,
} from "@slotform/query/send";
import type { Mutation } from "@slotform/ui-core/form";
import type { QueryListeners } from "@slotform/ui-core/listen";
import {
	PortProvider,
	type ReadPort,
	type SendHow,
	type Sending,
} from "@slotform/ui-core/react/port";
import { useQuery as useQueryState } from "@slotform/ui-core/react/read";
import { useScopeIds } from "@slotform/ui-core/react/scope";
import type {
	Observed,
	Query,
	ReadAnswer,
	WindowState,
} from "@slotform/ui-core/read";
import { mergeScope, type ScopeIds } from "@slotform/ui-core/scope";
import {
	hashKey,
	keepPreviousData,
	MutationCache,
	MutationObserver,
	type MutationObserverOptions,
	onlineManager,
	QueryClient,
	type QueryClientConfig,
	QueryClientProvider,
	skipToken,
	type UseMutationOptions,
	type UseQueryOptions,
	useInfiniteQuery,
	useMutation,
	useQueries,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import {
	type ReactNode,
	useCallback,
	useEffect,
	useId,
	useMemo,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";

export { useMutation } from "@slotform/ui-core/react/acts";
export {
	useOnline,
	useQuery,
	useRefresh,
} from "@slotform/ui-core/react/read";
export { skipToken } from "@tanstack/react-query";

declare module "@tanstack/react-query" {
	interface Register {
		queryMeta: ReadsMeta & { reach?: Reach } & Record<string, unknown>;
		mutationMeta: Partial<WritesMeta> & Record<string, unknown>;
	}
}

const DEFAULTS: QueryClientConfig = {
	defaultOptions: {
		queries: {
			retry: retryOnce,
			staleTime: 30_000,
		},
	},
};

function refreshingMutationCache(
	getQueryClient: () => QueryClient,
): MutationCache {
	return new MutationCache({
		onMutate: () => guardReach(getQueryClient()),
		onSettled: (_data, error, variables, _onMutateResult, mutation) => {
			const writes = mutation.meta?.writes ?? [];
			if (writes.length === 0) return;
			if (error && !mayHaveApplied(error)) return;
			const key = mutation.meta?.scope ?? null;
			const input = (variables as Sent | undefined)?.input;
			const meets = readsMeet({
				writes,
				records: recordsOf(mutation.meta?.records ?? {}, input),
				scope: key
					? { key, id: (input as Record<string, unknown> | undefined)?.[key] }
					: null,
			});
			const client = getQueryClient();
			void client.invalidateQueries({
				predicate: (query) => meets(query) && isStreamQuery(query),
			});
			return client.invalidateQueries({
				predicate: (query) => meets(query) && !isStreamQuery(query),
			});
		},
	});
}

export function createQueryClient(config?: QueryClientConfig): QueryClient {
	const queryClient: QueryClient = new QueryClient({
		...DEFAULTS,
		...config,
		defaultOptions: {
			...DEFAULTS.defaultOptions,
			...config?.defaultOptions,
			queries: {
				...DEFAULTS.defaultOptions?.queries,
				...config?.defaultOptions?.queries,
			},
		},
		mutationCache:
			config?.mutationCache ?? refreshingMutationCache(() => queryClient),
	});

	return queryClient;
}

const clients = new WeakMap<object, unknown>();

const NO_SCOPE: ScopeIds = Object.freeze({});

const bound = new WeakMap<ScopeIds, WeakMap<object, object>>();

/** The app's operations, `api`: `api.x.y.query(input)` and `api.x.y.mutation()`, over a client of the app's RPC endpoint that `config` describes. A scoped operation takes its id in the input, or is called on `useScoped(api)` under a `ScopeBoundary`. */
export function createApi<TRouter>(
	config: Omit<ClientConfig, "schema"> = {},
): Api<TRouter> {
	const client = createClient<TRouter>({ ...config, schema: SCHEMA });
	const api = apiOf<TRouter>(client, SCHEMA, NO_SCOPE);
	clients.set(api, client);
	return api;
}

/** `api` with `scope` fixed, for a query made outside any boundary: a route `loader` runs before the boundary renders, so it names the ids it resolved. */
export function scoped<A extends object>(api: A, scope: ScopeIds): A {
	const client = clients.get(api);
	if (client === undefined) {
		throw new Error("scoped: pass the `api` createApi made");
	}
	return apiOf(client, SCHEMA, scope, true) as A;
}

/** `api` bound to the ids of the nearest `ScopeBoundary`: its queries and sends carry the scope they were made in, so sibling boundaries never share one and a send never takes a scope it was not made under. A scoped operation called outside every boundary throws before any request. */
export function useScoped<A extends object>(api: A): A {
	const ids = useScopeIds();
	const client = clients.get(api);
	if (client === undefined) {
		throw new Error("useScoped: pass the `api` createApi made");
	}
	let byApi = bound.get(ids);
	if (byApi === undefined) {
		byApi = new WeakMap();
		bound.set(ids, byApi);
	}
	let made = byApi.get(api);
	if (made === undefined) {
		made = apiOf(client, SCHEMA, ids);
		byApi.set(api, made);
	}
	return made as A;
}

const NO_MUTATION: Mutation = {
	kind: "mutation",
	path: "",
	options: {
		mutationFn: () => Promise.reject(new Error("No mutation to send")),
	},
};

const ignore = () => undefined;

type Mutate = (sent: Sent) => Promise<unknown>;

type Sender = (
	mutation: Mutation,
	given: unknown,
	mutate?: Mutate,
) => Promise<unknown>;

function passing(
	client: QueryClient,
	mutation: Mutation,
): { run: Mutate; done: () => void } {
	const observer = new MutationObserver(
		client,
		mutation.options as MutationObserverOptions<unknown, Error, Sent>,
	);
	return {
		run: (sent) => observer.mutate(sent),
		done: () => observer.reset(),
	};
}

function targetsOf(
	meta: Partial<WritesMeta> | undefined,
	scope: string | null,
	input: unknown,
): string[] {
	const id = scope
		? (input as Record<string, unknown> | undefined)?.[scope]
		: undefined;
	return (meta?.writes ?? []).map((entity) =>
		hashKey([scope, id ?? null, entity]),
	);
}

function recordOf(
	meta: Partial<WritesMeta> | undefined,
	scope: string | null,
	input: unknown,
): string | null {
	const [target] = Object.entries(meta?.records ?? {});
	if (!target) return null;
	const fields = input as Record<string, unknown> | undefined;
	return hashKey([
		scope,
		scope ? (fields?.[scope] ?? null) : null,
		target[0],
		fields?.[target[1]] ?? null,
	]);
}

function sender(client: QueryClient): Sender {
	const open = new Map<string, string>();
	const after = createLanes();
	const carry = createCarries();
	return async (mutation, given, mutate) => {
		const scope = SCHEMA[mutation.path]?.scope ?? null;
		const meta = (mutation.options as { meta?: Partial<WritesMeta> }).meta;
		const input = mergeScope(
			meta?.ids ?? NO_SCOPE,
			given,
			mutation.path,
			scope,
		);
		const field = SCHEMA[mutation.path]?.revisionField ?? null;
		const record = field === null ? null : recordOf(meta, scope, input);
		return after(targetsOf(meta, scope, input), async () => {
			const hash = hashKey([mutation.path, input]);
			const submission = open.get(hash) ?? crypto.randomUUID();
			open.set(hash, submission);
			const { run, done } = mutate
				? { run: mutate, done: ignore }
				: passing(client, mutation);
			const { input: sent, revised } = carry(record, field, input);
			try {
				const output = await run({ input: sent, submission, revised });
				open.delete(hash);
				return output;
			} catch (error) {
				if (!mayHaveApplied(error)) open.delete(hash);
				throw error;
			} finally {
				done();
			}
		});
	};
}

function useSend<I, O>(
	send: Sender,
	given: Mutation | undefined,
	how: SendHow = {},
): Sending<I, O> {
	const cache = useQueryClient().getMutationCache();
	const hook = useId();
	const mutation = given ?? NO_MUTATION;
	const key = how.key ?? null;
	const mutationKey = useMemo(
		() => ["slotform", "send", mutation.path, hook, key],
		[mutation.path, hook, key],
	);
	const { mutateAsync } = useMutation({
		...(mutation.options as UseMutationOptions<O, Error, Sent>),
		mutationKey,
	});
	const submit = useCallback(
		(input: I) => send(mutation, input, mutateAsync) as Promise<O>,
		[send, mutation, mutateAsync],
	);
	const latest = useRef(submit);
	useEffect(() => {
		latest.current = submit;
	});
	const once = how.once === true && key !== null;
	const sent = useMemo(() => {
		const read: Query<O> = sendRead<O>({
			queryKey: mutationKey,
			once,
			resend: () =>
				latest.current(
					(latestSend(cache, read)?.state.variables as Sent | undefined)
						?.input as I,
				),
		});
		return read;
	}, [cache, mutationKey, once]);
	useEffect(() => {
		if (once && !latestSend(cache, sent)) {
			latest.current(undefined as I).catch(ignore);
		}
	});
	return useMemo(
		() => Object.assign((input: I) => submit(input), { sent }),
		[submit, sent],
	);
}

const subscribeOnline = (notify: () => void) => onlineManager.subscribe(notify);
const isOnline = () => onlineManager.isOnline();

const IDLE: UseQueryOptions<unknown, unknown, unknown> = {
	queryKey: ["slotform", "window", "idle"],
	queryFn: skipToken,
};

const NO_SENDS = null;

function useSends(
	cache: MutationCache,
	observed: readonly Observed[],
): readonly (ReadAnswer | undefined)[] | null {
	const last = useRef<readonly (ReadAnswer | undefined)[] | null>(NO_SENDS);
	const subscribe = useCallback(
		(notify: () => void) => cache.subscribe(notify),
		[cache],
	);
	const snapshot = () => {
		if (!observed.some((o) => o.read.kind === "send")) return NO_SENDS;
		const next = observed.map((o) =>
			o.read.kind === "send" ? sendAnswer(cache, o.read) : undefined,
		);
		const was = last.current;
		if (was?.length === next.length && was.every((a, at) => a === next[at])) {
			return was;
		}
		last.current = next;
		return next;
	};
	return useSyncExternalStore(subscribe, snapshot, snapshot);
}

function useAnswers<R>(
	client: QueryClient,
	observed: readonly Observed[],
	combine: (answers: readonly ReadAnswer[]) => R,
): R {
	const sends = useSends(client.getMutationCache(), observed);
	const merged = useMemo(
		() =>
			sends === NO_SENDS
				? combine
				: (answers: readonly ReadAnswer[]) => {
						let at = 0;
						return combine(
							sends.map((sent) => sent ?? (answers[at++] as ReadAnswer)),
						);
					},
		[combine, sends],
	);
	return useQueries({
		queries: observed
			.filter((o) => o.read.kind !== "send")
			.map(observedOptions),
		combine: merged,
	});
}

function readPort(client: QueryClient): ReadPort {
	const send = sender(client);
	return {
		send,
		outcome,
		useReads(observed, combine) {
			return useAnswers(client, observed, combine);
		},
		useWindowState(read) {
			const options = read ? queryOptionsOf(read) : IDLE;
			const query = useQuery({
				...options,
				enabled: false,
				placeholderData:
					options.meta?.lifetime === "observed" ? undefined : keepPreviousData,
			});
			return {
				state: query.data as WindowState | undefined,
				kept: query.isPlaceholderData,
			};
		},
		useNextPage(read) {
			const query = useInfiniteQuery({
				...pagesOptionsOf(read),
				enabled: false,
			});
			return {
				next: query.hasNextPage,
				fetching: query.isFetchingNextPage,
				failed: query.isFetchNextPageError,
				fetch: async () => {
					const next = await query.fetchNextPage();
					if (refusalOf(next.error)?.reason !== "stale") return next;
					return client.resetQueries({
						queryKey: read.options.queryKey,
						exact: true,
					});
				},
			};
		},
		useSend(mutation, how) {
			return useSend(send, mutation, how);
		},
		useOnline() {
			return useSyncExternalStore(subscribeOnline, isOnline, isOnline);
		},
		fetchingNext(read) {
			return (
				client.getQueryCache().find({ queryKey: read.options.queryKey })?.state
					.fetchMeta?.fetchMore?.direction === "forward"
			);
		},
		retry(read) {
			if (read.kind === "send") return resend(read);
			return client.refetchQueries({
				queryKey: read.options.queryKey,
				exact: true,
			});
		},
		ensurePages(read, pages) {
			return ensurePages(client, read, pages);
		},
		extend(read) {
			return extendWindow(client, read);
		},
		reconciled(reads, since) {
			return whenReconciled(client.getQueryCache(), reads, since);
		},
		act(onAct) {
			return heldAct(client.getMutationCache(), onAct);
		},
		carry(children) {
			return (
				<QueryClientProvider client={client}>{children}</QueryClientProvider>
			);
		},
		refusal,
		retries,
		issues,
		schemaOf(path) {
			return SCHEMA[path];
		},
		may(organizationId, can) {
			return ability(organizationId).select((rules) =>
				rules.can(can[0], can[1]),
			);
		},
		warm(route, params) {
			if (!("preload" in route)) return;
			const { preload } = route;
			if (typeof preload === "function") preload(client, params);
		},
	};
}

export interface QueryProviderProps {
	client?: QueryClient;
	listen?: QueryListeners;
	children: ReactNode;
}

export function QueryProvider(props: QueryProviderProps) {
	const [client] = useState(() => props.client ?? createQueryClient());
	const [port] = useState(() => readPort(client));
	const { listen } = props;
	useEffect(() => (listen ? listenQueries(listen) : undefined), [listen]);
	useEffect(() => watchUnheld(client.getQueryCache()), [client]);
	useEffect(() => watchActs(client.getMutationCache()), [client]);
	useEffect(() => forgetObserved(client), [client]);
	useEffect(() => retireOnCallerChange(client), [client]);
	return (
		<QueryClientProvider client={client}>
			<PortProvider port={port}>{props.children}</PortProvider>
		</QueryClientProvider>
	);
}

/** The router's context under `QueryProvider`: `{ queryClient }`, which a route's `loader` hands to `preload`. */
export function useRouterContext(): { queryClient: QueryClient } {
	return { queryClient: useQueryClient() };
}

export function useAbility<Tuple extends AbilityTuple = AbilityTuple>(
	organizationId: string | undefined,
	recordRules?: RecordRules<Tuple>,
): MongoAbility<Tuple>;
export function useAbility(
	organizationId: string | undefined,
	recordRules?: PackedRulesLike,
): MongoAbility {
	const rules = useQueryState(
		useMemo(() => orgRules(organizationId), [organizationId]),
	).data;
	return composeAbility(rules, recordRules);
}
