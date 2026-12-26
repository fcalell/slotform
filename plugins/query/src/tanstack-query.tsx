/// <reference path="./virtual.d.ts" />

import { SCHEMA } from "virtual:slotform-schema";
import type { AbilityTuple, MongoAbility } from "@casl/ability";
import { type ClientConfig, createClient } from "@slotform/api/client";
import type { ReadsMeta } from "@slotform/api/query-invalidation";
import {
	ability,
	composeAbility,
	orgRules,
	type PackedRulesLike,
	type RecordRules,
} from "@slotform/query/ability-client";
import {
	guardDecision,
	heldAct,
	issues,
	outcome,
	type Reach,
	refusal,
	repeats,
	retries,
	watchActs,
	whenReconciled,
} from "@slotform/query/acts";
import { type Api, apiOf } from "@slotform/query/api";
import type { Callers } from "@slotform/query/caller";
import {
	createInstallations,
	type Installations,
} from "@slotform/query/installations";
import { listenQueries } from "@slotform/query/listen";
import {
	ensurePages,
	extendWindow,
	fetchNext,
	forgetObserved,
	noteAffected,
	observedOptions,
	pagesOptionsOf,
	queryOptionsOf,
	retryOnce,
	sameRows,
	watchUnheld,
} from "@slotform/query/read";
import {
	attemptOf,
	type Binding,
	type CommandOptions,
	type Slot,
	type SubmissionStatus,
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
import {
	type Destination,
	DestinationContext,
} from "@slotform/ui-core/react/task";
import type {
	Observed,
	Query,
	ReadAnswer,
	WindowState,
} from "@slotform/ui-core/read";
import type { ScopeIds } from "@slotform/ui-core/scope";
import type { Caller } from "@slotform/ui-core/task";
import {
	hashKey,
	type InvalidateOptions,
	type InvalidateQueryFilters,
	type MutationCache,
	onlineManager,
	QueryClient,
	type QueryClientConfig,
	QueryClientProvider,
	type QueryKey,
	skipToken,
	type UseQueryOptions,
	useInfiniteQuery,
	useQueries,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import {
	type ReactNode,
	use,
	useCallback,
	useEffect,
	useId,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";

export { type NotRun, notRun } from "@slotform/query/send";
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

class RefreshingClient extends QueryClient {
	override invalidateQueries<TTaggedQueryKey extends QueryKey = QueryKey>(
		filters?: InvalidateQueryFilters<TTaggedQueryKey>,
		options?: InvalidateOptions,
	): Promise<void> {
		noteAffected(this.getQueryCache().findAll(filters));
		return super.invalidateQueries(filters, options);
	}
}

/** The query client `QueryProvider` runs on: a first answer asked before a write or a live change reached what it reads is asked again, never taken. */
export function createQueryClient(config?: QueryClientConfig): QueryClient {
	return new RefreshingClient({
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
	});
}

const apis = new WeakMap<object, { client: unknown; installation?: string }>();

const NO_SCOPE: ScopeIds = Object.freeze({});

const bound = new WeakMap<ScopeIds, WeakMap<object, object>>();

/** The app's operations, `api`: `api.x.y.query(input)` and `api.x.y.mutation()`, over a client of the app's RPC endpoint that `config` describes. A scoped operation takes its id in the input, or is called on `useScoped(api)` under a `ScopeBoundary`. An app that speaks to several installations at once makes one `api` for each and names it in `installation`: their answers, callers, writes and reach stay apart. */
export function createApi<TRouter>({
	installation,
	...config
}: Omit<ClientConfig, "schema"> & {
	installation?: string;
} = {}): Api<TRouter> {
	const client = createClient<TRouter>({ ...config, schema: SCHEMA });
	const api = apiOf<TRouter>(client, SCHEMA, {
		ids: NO_SCOPE,
		lenient: false,
		installation,
	});
	apis.set(api, { client, installation });
	return api;
}

function bind<A extends object>(
	api: A,
	caller: string,
	to: Omit<Binding, "installation">,
): A {
	const made = apis.get(api);
	if (made === undefined)
		throw new Error(`${caller}: pass the \`api\` createApi made`);
	const { client, installation } = made;
	return apiOf(client, SCHEMA, { ...to, installation }) as A;
}

/** `api` with `scope` fixed, for a call made outside any boundary: a route `loader` runs before the boundary renders, so it names the ids it resolved, and a row of a list over several scopes carries the `api` of its own. An operation whose scope is not among the ids passes without it. */
export function scoped<A extends object>(api: A, scope: ScopeIds): A {
	return bind(api, "scoped", { ids: scope, lenient: true });
}

/** `api` bound to the ids of the nearest `ScopeBoundary`: its queries and sends carry the scope they were made in, so sibling boundaries never share one and a send never takes a scope it was not made under. A scoped operation called outside every boundary throws before any request. */
export function useScoped<A extends object>(api: A): A {
	const ids = useScopeIds();
	let byApi = bound.get(ids);
	if (byApi === undefined) {
		byApi = new WeakMap();
		bound.set(ids, byApi);
	}
	let made = byApi.get(api);
	if (made === undefined) {
		made = bind(api, "useScoped", { ids, lenient: false });
		byApi.set(api, made);
	}
	return made as A;
}

const NO_MUTATION: Mutation = {
	kind: "mutation",
	path: "",
	options: {},
};

const installationOf = (mutation: Mutation) =>
	(mutation.options as Partial<CommandOptions>).installation;

function useCaller(
	callers: Callers,
	scope: { key: string; id: unknown } | null,
): Caller {
	const now = () => callers.of(scope);
	return useSyncExternalStore(callers.subscribe, now, now);
}

function useSend<I, O>(
	installations: Installations,
	given: Mutation | undefined,
	how: SendHow = {},
): Sending<I, O> {
	const mutation = given ?? NO_MUTATION;
	const { path } = mutation;
	const installation = installationOf(mutation);
	const { callers, commands } = installations.of(installation);
	const { generation } = useCaller(callers, null);
	const hook = useId();
	const { key = null, urgent } = how;
	const [slots] = useState(
		() => new Map<string, { sent: Query<O>; slot: Slot }>(),
	);
	const queryKey = [
		"slotform",
		installation ?? null,
		"send",
		generation,
		path,
		hook,
		key,
	];
	const hash = hashKey(queryKey);
	let held = slots.get(hash);
	if (held === undefined) {
		const slot: Slot = { current: undefined };
		held = { slot, sent: sendRead<O>(queryKey, slot) };
		slots.set(hash, held);
	}
	const { sent, slot } = held;
	const latest = useRef(mutation);
	useLayoutEffect(() => {
		latest.current = mutation;
	});
	return useMemo(
		() =>
			Object.assign(
				async (input: I): Promise<O> => {
					guardDecision(path);
					return commands.send(
						latest.current,
						input,
						{ urgent },
						slot,
					) as Promise<O>;
				},
				{ sent },
			),
		[commands, path, slot, sent, urgent],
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
			o.read.kind === "send" ? sendAnswer(o.read) : undefined,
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

type Combined<R> = { readonly value: R } | { readonly thrown: unknown };

function useAnswers<R>(
	client: QueryClient,
	observed: readonly Observed[],
	combine: (answers: readonly ReadAnswer[]) => R,
): R {
	const sends = useSends(client.getMutationCache(), observed);
	const merged = useMemo(
		() =>
			(answers: readonly ReadAnswer[]): Combined<R> => {
				let at = 0;
				try {
					return {
						value: combine(
							sends === NO_SENDS
								? answers
								: sends.map((sent) => sent ?? (answers[at++] as ReadAnswer)),
						),
					};
				} catch (thrown) {
					return { thrown };
				}
			},
		[combine, sends],
	);
	const combined = useQueries({
		queries: observed
			.filter((o) => o.read.kind !== "send")
			.map(observedOptions),
		combine: merged,
	});
	if ("thrown" in combined) throw combined.thrown;
	return combined.value;
}

function readPort(client: QueryClient, installations: Installations): ReadPort {
	const { callers } = installations.of(undefined);
	const commandsOf = (mutation: Mutation) =>
		installations.of(installationOf(mutation)).commands;
	return {
		useCaller: (scope) => useCaller(callers, scope),
		generation: (scope) => callers.of(scope).generation,
		review: (mutation, input) => commandsOf(mutation).review(mutation, input),
		send: (mutation, input, how) =>
			commandsOf(mutation).send(mutation, input, how),
		start(mutation, input, how) {
			const slot: Slot = { current: undefined };
			const sent = sendRead<unknown>(
				["slotform", null, "send", mutation.path, crypto.randomUUID()],
				slot,
			);
			commandsOf(mutation)
				.send(mutation, input, how, slot)
				.catch(() => undefined);
			return sent;
		},
		submissionOf: (error) => attemptOf(error)?.submission,
		check: (error) =>
			installations.of(attemptOf(error)?.to.installation).commands.check(error),
		outcome,
		ask: <T,>(read: Query<T>) =>
			client.fetchQuery({
				...queryOptionsOf(read),
				staleTime: 0,
			}) as Promise<T>,
		useReads(observed, combine) {
			return useAnswers(client, observed, combine);
		},
		useWindowState(read) {
			const options = read ? queryOptionsOf(read) : IDLE;
			const query = useQuery({
				...options,
				enabled: false,
				placeholderData: (held, previous) =>
					sameRows(previous?.meta, options.meta) ? held : undefined,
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
				fetch: () => fetchNext(client, read),
			};
		},
		useSend(mutation, how) {
			return useSend(installations, mutation, how);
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
			if (read.kind === "send") return Promise.resolve();
			return client.refetchQueries({
				queryKey: read.options.queryKey,
				exact: true,
			});
		},
		ensurePages(read, pages, again) {
			return ensurePages(client, read, pages, again);
		},
		extend(read) {
			return extendWindow(client, read);
		},
		reconciled(reads, since) {
			return whenReconciled(client.getQueryCache(), reads, since);
		},
		act(onAct, how) {
			return heldAct(client.getMutationCache(), onAct, how);
		},
		carry(children) {
			return (
				<QueryClientProvider client={client}>{children}</QueryClientProvider>
			);
		},
		refusal,
		retries,
		repeats,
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
	/** Answers what became of a submission from the app's own record of it: an act whose outcome is unknown then offers Check. */
	status?: SubmissionStatus;
	children: ReactNode;
}

const HERE: Destination = Object.freeze({
	installation: globalThis.location?.origin ?? "",
	origin: globalThis.location?.origin ?? "",
});

export function QueryProvider(props: QueryProviderProps) {
	const destination = use(DestinationContext) ?? HERE;
	const { installation, origin } = destination;
	return (
		<Bound
			key={hashKey([installation, origin])}
			{...props}
			destination={destination}
		>
			{props.children}
		</Bound>
	);
}

function Bound(props: QueryProviderProps & { destination: Destination }) {
	const [client] = useState(() => props.client ?? createQueryClient());
	const status = useRef(props.status);
	useLayoutEffect(() => {
		status.current = props.status;
	});
	const [{ installations, port }] = useState(() => {
		const installations = createInstallations(
			client,
			props.destination,
			SCHEMA,
			() => status.current,
		);
		return { installations, port: readPort(client, installations) };
	});
	const { listen } = props;
	useLayoutEffect(() => installations.watch(), [installations]);
	useEffect(() => (listen ? listenQueries(listen) : undefined), [listen]);
	useEffect(() => watchUnheld(client.getQueryCache()), [client]);
	useEffect(() => watchActs(client.getMutationCache()), [client]);
	useEffect(() => forgetObserved(client), [client]);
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
