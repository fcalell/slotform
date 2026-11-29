import type { ClientContext } from "@orpc/client";
import type { ProcedureUtils } from "@orpc/tanstack-query";
import { isNotFound } from "@slotform/api/client";
import {
	dev,
	heldStandIn,
	type Page,
	placeholderData,
	type Read,
	type ReadHow,
	type ReadKind,
	readOf,
	type SortSchema,
	type WindowPage,
	type WindowState,
} from "@slotform/ui-core/read";
import type {
	InfiniteData,
	Query,
	QueryCache,
	QueryClient,
	QueryFunction,
	QueryFunctionContext,
	QueryKey,
	SkipToken,
	UseInfiniteQueryOptions,
	UseQueryOptions,
} from "@tanstack/react-query";
import {
	hashKey,
	skipToken,
	experimental_streamedQuery as streamedQuery,
} from "@tanstack/react-query";
import { isNode, READ_KEYS, type ReadKey } from "./read-keys.ts";

// biome-ignore-start lint/suspicious/noExplicitAny: a read of any output is one options type (variance)
/** A read's TanStack options: a pages read's are infinite-query options, tagged `_type: "infinite"`. */
export type ReadOptions =
	| UseQueryOptions<any, any, any, any>
	| (UseInfiniteQueryOptions<any, any, any, any, any> & { _type: "infinite" });
// biome-ignore-end lint/suspicious/noExplicitAny: ReadOptions ends

/** Whether a read's options are a pages read's infinite-query options. */
export const isPagesOptions = <O extends object>(
	options: O,
): options is Extract<O, { getNextPageParam: unknown }> =>
	"getNextPageParam" in options;

declare module "@slotform/ui-core/read" {
	interface ReadBinding {
		readonly options: ReadOptions;
	}
}

const WINDOW_PAGES = 24;

function withPage(
	state: WindowState,
	page: number,
	rows: readonly unknown[],
	wanted: readonly number[],
): WindowState {
	const kept: Record<number, readonly unknown[]> = {
		...state.pages,
		[page]: rows,
	};
	const keys = Object.keys(kept).map(Number);
	const far = (p: number) =>
		Math.min(...wanted.map((w) => Math.abs(w - p)), Number.POSITIVE_INFINITY);
	const droppable = keys
		.filter((p) => p !== 0 && p !== page && !wanted.includes(p))
		.sort((a, b) => far(b) - far(a));
	for (const p of droppable.slice(0, Math.max(0, keys.length - WINDOW_PAGES))) {
		delete kept[p];
	}
	return { ...state, pages: kept };
}

const inflight = new WeakMap<QueryClient, Map<string, Promise<void>>>();
const failed = new WeakMap<QueryClient, Map<string, number>>();
const RETRY_AFTER = 2000;

/** Loads the pages of a window read that are not loaded, each once whoever asks, into the read's query. */
export async function ensurePages(
	client: QueryClient,
	read: Read<unknown>,
	wanted: readonly number[],
): Promise<void> {
	const { queryKey } = read.options;
	const state = client.getQueryData<WindowState>(queryKey as QueryKey);
	if (!state || !read.page) return;
	const hash = read.key;
	const flying = inflight.get(client) ?? new Map<string, Promise<void>>();
	inflight.set(client, flying);
	const lately = failed.get(client) ?? new Map<string, number>();
	failed.set(client, lately);
	const missing = wanted.filter(
		(page) =>
			page >= 0 && page * state.size < state.total && !state.pages[page],
	);
	await Promise.all(
		missing.map((page) => {
			const id = `${hash}:${page}`;
			const running = flying.get(id);
			if (running) return running;
			if (Date.now() - (lately.get(id) ?? 0) < RETRY_AFTER) {
				return Promise.reject(new Error(`Page ${page} failed`));
			}
			const load = (read.page as NonNullable<Read<unknown>["page"]>)(
				page * state.size,
			)
				.then((answer) => {
					lately.delete(id);
					const now = client.getQueryData<WindowState>(queryKey as QueryKey);
					if (!now || now.size !== state.size) return;
					if (answer.total !== now.total) {
						void client.invalidateQueries({
							queryKey: queryKey as QueryKey,
							exact: true,
						});
						return;
					}
					client.setQueryData(
						queryKey as QueryKey,
						withPage(now, page, answer.data, wanted),
					);
				})
				.catch((error) => {
					lately.set(id, Date.now());
					throw error;
				})
				.finally(() => flying.delete(id));
			flying.set(id, load);
			return load;
		}),
	);
}

export function holdOf(client: QueryClient, elapsed: number): number {
	const hold = client.getDefaultOptions().queries?.meta?.hold;
	return typeof hold === "function"
		? (hold as (e: number) => number)(elapsed)
		: 0;
}

export function withHold(
	client: QueryClient,
	hold: ((elapsed: number) => number) | undefined,
): QueryClient {
	const defaults = client.getDefaultOptions();
	if (hold && defaults.queries?.meta?.hold !== hold) {
		client.setDefaultOptions({
			...defaults,
			queries: {
				...defaults.queries,
				meta: { ...defaults.queries?.meta, hold },
			},
		});
	}
	return client;
}

function held<T, P>(
	queryFn: QueryFunction<T, QueryKey, P>,
): QueryFunction<T, QueryKey, P> {
	return async (ctx) => {
		const first = ctx.client.getQueryData(ctx.queryKey) === undefined;
		const start = Date.now();
		const data = await queryFn(ctx);
		if (!first) return data;
		const wait = holdOf(ctx.client, Date.now() - start);
		if (wait <= 0 || ctx.signal.aborted) return data;
		await new Promise<void>((done) => {
			const timer = setTimeout(finish, wait);
			function finish(): void {
				clearTimeout(timer);
				ctx.signal.removeEventListener("abort", finish);
				done();
			}
			ctx.signal.addEventListener("abort", finish);
		});
		return data;
	};
}

export const isStreamQuery = (query: { meta?: Record<string, unknown> }) =>
	query.meta?.stream === true;

/** A stream read: `stop` ends the run in flight, whose query lands success with the data so far, and resolves with that data; with no run in flight it resolves with `undefined`. */
export interface StreamRead<T, Q = unknown> extends Read<T, Q> {
	stop(): Promise<T | undefined>;
}

function stoppable<T>(
	queryFn: QueryFunction<T, QueryKey> | SkipToken | undefined,
): {
	queryFn: QueryFunction<T, QueryKey> | SkipToken | undefined;
	stop: () => Promise<T | undefined>;
} {
	let current: { controller: AbortController; run: Promise<T> } | undefined;
	const stop = async (): Promise<T | undefined> => {
		if (!current) return undefined;
		current.controller.abort();
		return current.run;
	};
	if (typeof queryFn !== "function") return { queryFn, stop };
	return {
		queryFn: (context) => {
			const controller = new AbortController();
			const { signal } = context;
			const abort = () => controller.abort();
			signal.addEventListener("abort", abort, { once: true });
			if (signal.aborted) abort();
			const run = (async () => {
				try {
					return await queryFn({ ...context, signal: controller.signal });
				} finally {
					signal.removeEventListener("abort", abort);
					if (current?.controller === controller) current = undefined;
				}
			})();
			current = { controller, run };
			return run;
		},
		stop,
	};
}

export function read<T, E = unknown, Q = unknown>(
	options: UseQueryOptions<T, E, T, QueryKey>,
	how: ReadHow<T, Q> & { kind: "stream" },
): StreamRead<T, Q>;
export function read<P, E = unknown, Q = unknown, C = unknown>(
	options: UseInfiniteQueryOptions<P, E, InfiniteData<P, C>, QueryKey, C>,
	how: ReadHow<unknown, Q> & { kind: "pages" },
): Read<unknown, Q>;
export function read<T, E = unknown, Q = unknown>(
	options: UseQueryOptions<T, E, T, QueryKey>,
	how?: ReadHow<T, Q> & { kind?: Exclude<ReadKind, "pages"> },
): Read<T, Q>;
export function read<T, E = unknown, Q = unknown>(
	options:
		| UseQueryOptions<T, E, T, QueryKey>
		| UseInfiniteQueryOptions<T, E, InfiniteData<T>, QueryKey, unknown>,
	how: ReadHow<T, Q> = {},
): Read<T, Q> | StreamRead<T, Q> {
	const kind = how.kind ?? "query";
	const bound = (readOptions: ReadOptions) =>
		readOf<T, Q>(readOptions, hashKey(readOptions.queryKey), {
			...how,
			kind,
			missing: how.missing ?? isNotFound,
		});
	if (isPagesOptions(options)) {
		const pageFn = options.queryFn;
		return bound({
			...options,
			...(typeof pageFn === "function" && { queryFn: held(pageFn) }),
			_type: "infinite",
		});
	}
	const queryFn = options.queryFn;
	if (kind === "stream") {
		const runs = stoppable(queryFn);
		return Object.assign(
			bound({
				...options,
				queryFn: runs.queryFn,
				meta: { ...options.meta, stream: true },
			}),
			{ stop: runs.stop },
		);
	}
	const own =
		typeof queryFn === "function"
			? { ...options, queryFn: held(queryFn) }
			: options;
	return bound(own);
}

/** A stream read whose value folds the chunks of `stream` from `initialValue` through `reducer`, written to its query as each arrives. `onDone` gets the whole value when the stream ends on its own, never after `stop` or a cancel. */
export function streamRead<C, T>({
	queryKey,
	stream,
	reducer,
	initialValue,
	onDone,
}: {
	queryKey: QueryKey;
	stream: (signal: AbortSignal) => AsyncIterable<C>;
	reducer: (value: T, chunk: C) => T;
	initialValue: T;
	onDone?: (value: T) => void;
}): StreamRead<T> {
	const streamed = streamedQuery<C, T>({
		streamFn: ({ signal }) => stream(signal),
		reducer,
		initialValue,
	});
	return read<T>(
		{
			queryKey,
			queryFn: async (context) => {
				const value = await streamed(context);
				if (!context.signal.aborted) onDone?.(value);
				return value;
			},
			staleTime: Number.POSITIVE_INFINITY,
			retry: false,
		},
		{ kind: "stream" },
	);
}

function sortColumns(
	schema: SortSchema,
	path: readonly string[],
): readonly string[] | undefined {
	const properties = (
		schema[path.join(".")]?.input as Record<string, unknown> | null | undefined
	)?.properties as
		| Record<string, { properties?: Record<string, { enum?: unknown }> }>
		| undefined;
	const columns = properties?.sort?.properties?.column?.enum;
	return Array.isArray(columns) ? (columns as string[]) : undefined;
}

function queryOfInput(input: unknown): unknown {
	if (typeof input !== "object" || input === null) return undefined;
	const { cursor, offset, limit, sort, ...query } = input as Record<
		string,
		unknown
	>;
	return query;
}

type Sort = { column: string; direction: "asc" | "desc" } | undefined;

const isReadKey = (key: string | symbol): key is ReadKey =>
	(READ_KEYS as readonly (string | symbol)[]).includes(key);

type Procedure = ProcedureUtils<ClientContext, unknown, unknown, unknown>;

const isProcedure = (node: object): node is Procedure =>
	typeof Reflect.get(node, "queryOptions") === "function" &&
	typeof Reflect.get(node, "infiniteOptions") === "function";

export function withRead<U extends object>(target: U, schema: SortSchema): U {
	return readsAt(target, schema, []);
}

function readsAt<U extends object>(
	target: U,
	schema: SortSchema,
	path: readonly string[],
): U {
	const columns = sortColumns(schema, path);
	const build = (key: ReadKey, input: unknown): Read<unknown> => {
		if (!isProcedure(target)) {
			throw new Error(
				`${path.join(".")} is not a procedure, so it has no ${key}.`,
			);
		}
		const how: ReadHow<unknown, unknown> =
			key === "read"
				? {}
				: {
						query: queryOfInput(input),
						sorting:
							columns && input !== skipToken
								? {
										columns,
										by: (sort: Sort) =>
											build(key, { ...(input as object), sort }),
									}
								: undefined,
					};
		if (key === "read") return read(target.queryOptions({ input }));
		if (key === "pages") {
			return read(
				target.infiniteOptions({
					input:
						input === skipToken
							? skipToken
							: (cursor: string | undefined) => ({
									...(input as object),
									cursor,
								}),
					initialPageParam: undefined,
					getNextPageParam: (last: unknown) => (last as Page).nextCursor,
				}),
				{ ...how, kind: "pages" },
			);
		}
		return windowRead(target, input, how);
	};
	const make = (key: ReadKey) => (input?: unknown) => build(key, input);
	return new Proxy(target, {
		get(_, key) {
			const value: unknown = Reflect.get(target, key);
			if (isReadKey(key)) {
				if (!isNode(value)) return make(key);
				const child = readsAt(value, schema, [...path, key]);
				return new Proxy(make(key), { get: (_, k) => Reflect.get(child, k) });
			}
			if (typeof key !== "string") return value;
			return isNode(value) ? readsAt(value, schema, [...path, key]) : value;
		},
	});
}

// biome-ignore lint/suspicious/noExplicitAny: oRPC's utils proxy is dynamically typed
function windowRead(target: any, input: unknown, how: ReadHow): Read<unknown> {
	const at = (offset: number) =>
		target.queryOptions({
			input: input === skipToken ? skipToken : { ...(input as object), offset },
		});
	const base = at(0);
	const [route, options] = base.queryKey as [unknown, Record<string, unknown>];
	const { offset: _, ...merged } = (options.input ?? {}) as Record<
		string,
		unknown
	>;
	const queryKey = [
		route,
		{
			...options,
			type: "window",
			input: input === skipToken ? undefined : merged,
		},
	];
	const page = (offset: number): Promise<WindowPage> =>
		at(offset).queryFn({}) as Promise<WindowPage>;
	return read(
		{
			...base,
			queryKey,
			queryFn:
				input === skipToken
					? skipToken
					: async (context: QueryFunctionContext) => {
							const previous = context.client.getQueryData<WindowState>(
								context.queryKey,
							);
							const first = await at(0).queryFn({ signal: context.signal });
							const size = Math.max(first.data.length, 1);
							const held =
								previous?.size === size
									? Object.keys(previous.pages)
											.map(Number)
											.filter((p) => p > 0 && p * size < first.total)
									: [];
							const rest = await Promise.all(
								held.map((p) =>
									at(p * size)
										.queryFn({ signal: context.signal })
										.then((answer: WindowPage) => [p, answer.data] as const)
										.catch(() => undefined),
								),
							);
							return {
								total: first.total,
								size,
								pages: Object.fromEntries([
									[0, first.data],
									...rest.filter((entry) => entry !== undefined),
								]),
							} satisfies WindowState;
						},
		},
		{ ...how, kind: "window", page },
	);
}

export function retryOnce(failures: number, error: unknown): boolean {
	return !isNotFound(error) && failures < 1;
}

export function watchUnheld(cache: QueryCache): () => void {
	if (!dev()) return () => {};
	const named = new Map<string, number>();
	const tagged = (query: Query, tag: () => unknown) =>
		query.observers.some((o) => o.options.placeholderData === tag);
	const report = (query: Query) => {
		const key = query.queryHash;
		if (
			query.state.status !== "error" ||
			query.meta?.ambient === true ||
			query.state.data !== undefined ||
			!tagged(query, placeholderData) ||
			tagged(query, heldStandIn) ||
			named.get(key) === query.state.errorUpdatedAt
		) {
			return;
		}
		named.set(key, query.state.errorUpdatedAt);
		console.error(
			`The read ${key} failed and no frame holds it, so its failure draws nowhere. Give its Pane, Section, Sheet or Form \`read\`.`,
		);
	};
	let stopped = false;
	const unsubscribe = cache.subscribe((event) => {
		if (event.type === "updated" && event.action.type === "error") {
			report(event.query);
		} else if (
			event.type === "observerAdded" ||
			event.type === "observerRemoved"
		) {
			const hash = event.query.queryHash;
			setTimeout(() => {
				const query = stopped ? undefined : cache.get(hash);
				if (query) report(query);
			}, 0);
		}
	});
	return () => {
		stopped = true;
		unsubscribe();
	};
}
