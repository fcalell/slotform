/// <reference path="./virtual.d.ts" />

import { SCHEMA } from "virtual:slotform-schema";
import type { AbilityTuple, MongoAbility } from "@casl/ability";
import {
	createTanstackQueryUtils,
	OPERATION_CONTEXT_SYMBOL,
} from "@orpc/tanstack-query";
import { registerOperationContext } from "@slotform/api/client";
import {
	type EntityName,
	readsMeet,
	recordedWrites,
} from "@slotform/api/query-invalidation";
import type { RouterClient, ScopedRouterClient } from "@slotform/api/types";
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
	type Reach,
	refusal,
	retries,
	watchActs,
	whenReconciled,
} from "@slotform/query/acts";
import { listenQueries } from "@slotform/query/listen";
import {
	ensurePages,
	extendWindow,
	isStreamQuery,
	observedOptions,
	pagesOptionsOf,
	queryOptionsOf,
	retryOnce,
	watchUnheld,
	withRead,
} from "@slotform/query/read";
import { scoped as scopedBy, withScope } from "@slotform/query/scope";
import type { QueryListeners } from "@slotform/ui-core/listen";
import { PortProvider, type ReadPort } from "@slotform/ui-core/react/port";
import {
	planSelections,
	type QueryOf,
	type Read,
	type Selection,
	type WindowState,
} from "@slotform/ui-core/read";
import type { ScopeIds } from "@slotform/ui-core/scope";
import {
	keepPreviousData,
	MutationCache,
	QueryClient,
	type QueryClientConfig,
	QueryClientProvider,
	type SkipToken,
	skipToken,
	type UseMutationOptions,
	type UseQueryOptions,
	useInfiniteQuery,
	useMutation,
	useQueries,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { type ReactNode, useEffect, useMemo, useState } from "react";

export {
	experimental_streamedQuery as streamedQuery,
	QueryClient,
	QueryClientProvider,
	useInfiniteQuery,
	useMutation,
	useQuery,
	useQueryClient,
	useSuspenseQuery,
} from "@tanstack/react-query";

declare module "@tanstack/react-query" {
	interface Register {
		queryMeta: {
			reads?: readonly EntityName[];
			reach?: Reach;
		} & Record<string, unknown>;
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

function createAutoInvalidationMutationCache(
	getQueryClient: () => QueryClient,
): MutationCache {
	return new MutationCache({
		onMutate: () => guardReach(getQueryClient()),
		onSuccess: (_data, _variables, _onMutateResult, mutation) => {
			if (mutation.meta?.skipAutoInvalidation) return;
			const client = getQueryClient();
			const meets = readsMeet(recordedWrites(mutation.options.mutationKey));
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
			config?.mutationCache ??
			createAutoInvalidationMutationCache(() => queryClient),
	});

	return queryClient;
}

type Page<T> = { data: T[]; nextCursor: string | null };
type Windowed<T> = { data: T[]; total: number; offset: number };
type ReadsOf<C> = C extends (...a: infer A) => Promise<infer O>
	? {
			read(...a: { [K in keyof A]: A[K] | SkipToken }): Read<O>;
		} & (O extends Page<infer T>
			? {
					pages(
						input: Omit<A[0], "cursor"> | SkipToken,
					): Read<T[], QueryOf<A[0]>>;
				}
			: unknown) &
			(O extends Windowed<infer T>
				? {
						window(
							input: Omit<A[0], "offset"> | SkipToken,
						): Read<T[], QueryOf<A[0]>>;
					}
				: unknown)
	: { [K in keyof C]: ReadsOf<C[K]> };

export type ApiQueryUtils<TRouter> = ReturnType<
	typeof createTanstackQueryUtils<ScopedRouterClient<TRouter>>
> &
	ReadsOf<ScopedRouterClient<TRouter>>;

export function createApiQueryUtils<TRouter>(
	client: RouterClient<TRouter>,
): ApiQueryUtils<TRouter> {
	registerOperationContext(OPERATION_CONTEXT_SYMBOL);
	return withRead(
		withScope(createTanstackQueryUtils(client), SCHEMA),
		SCHEMA,
	) as ApiQueryUtils<TRouter>;
}

/** `scoped` from `@slotform/query/scope`, over the app's schema. */
export function scoped<U extends object>(utils: U, scope: ScopeIds): U {
	return scopedBy(utils, scope, SCHEMA);
}

const IDLE: UseQueryOptions<unknown, unknown, unknown> = {
	queryKey: ["slotform", "window", "idle"],
	queryFn: skipToken,
};

function readPort(client: QueryClient): ReadPort {
	return {
		useReads(observed, combine) {
			return useQueries({ queries: observed.map(observedOptions), combine });
		},
		useWindowState(read) {
			const query = useQuery({
				...(read ? queryOptionsOf(read) : IDLE),
				enabled: false,
				placeholderData: keepPreviousData,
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
				fetch: () => query.fetchNextPage(),
			};
		},
		useSend<I, O>(options: object | undefined) {
			return useMutation((options ?? {}) as UseMutationOptions<O, Error, I>)
				.mutateAsync;
		},
		fetchingNext(read) {
			return (
				client.getQueryCache().find({ queryKey: read.options.queryKey })?.state
					.fetchMeta?.fetchMore?.direction === "forward"
			);
		},
		retry(read) {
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
			return ability(organizationId).at((rules) => rules.can(can[0], can[1]));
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

export function useRead<T>(selection: Selection<T>): T | undefined {
	const plan = useMemo(() => planSelections([selection]), [selection]);
	const combine = useMemo(
		() => (results: Parameters<typeof plan.draw>[0]) => {
			const [drawn] = plan.draw(results);
			return drawn?.painted ? undefined : (drawn?.value as T);
		},
		[plan],
	);
	return useQueries({
		queries: plan.reads.map(queryOptionsOf),
		combine,
	});
}

export function useAbility<Tuple extends AbilityTuple = AbilityTuple>(
	organizationId: string | undefined,
	recordRules?: RecordRules<Tuple>,
): MongoAbility<Tuple>;
export function useAbility(
	organizationId: string | undefined,
	recordRules?: PackedRulesLike,
): MongoAbility {
	const rules = useRead(
		useMemo(() => orgRules(organizationId), [organizationId]),
	);
	return composeAbility(rules, recordRules);
}
