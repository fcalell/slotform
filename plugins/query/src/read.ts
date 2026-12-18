import type { ClientContext } from "@orpc/client";
import {
	OPERATION_CONTEXT_SYMBOL,
	type ProcedureUtils,
} from "@orpc/tanstack-query";
import { isNotFound } from "@slotform/api/client";
import {
	dev,
	heldStandIn,
	isPagesOptions,
	type Page,
	placeholderData,
	type Read,
	type ReadHow,
	type ReadKind,
	type ReadOptions,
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

const WINDOW_PAGES = 24;
const PAGE_REQUESTS = 2;
const RETRY_AFTER = 2000;

const idOf = (row: unknown): unknown =>
	isNode(row) ? Reflect.get(row, "id") : undefined;

function overlaps(
	pages: WindowState["pages"],
	page: number,
	rows: readonly unknown[],
): boolean {
	const ids = new Set<unknown>(rows.map(idOf).filter((id) => id !== undefined));
	if (ids.size === 0) return false;
	return Object.entries(pages).some(
		([at, loaded]) =>
			Number(at) !== page && loaded.some((row) => ids.has(idOf(row))),
	);
}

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
		.filter((p) => p >= state.reach && p !== page && !wanted.includes(p))
		.sort((a, b) => far(b) - far(a));
	for (const p of droppable.slice(0, Math.max(0, keys.length - WINDOW_PAGES))) {
		delete kept[p];
	}
	return { ...state, pages: kept };
}

interface Loads {
	generation: number;
	controller: AbortController;
	running: Map<number, Promise<void>>;
	failedAt: Map<number, number>;
	active: number;
	queue: (() => void)[];
	wanted: ReadonlySet<number>;
}

function slot(loads: Loads): Promise<void> {
	if (loads.active < PAGE_REQUESTS) {
		loads.active++;
		return Promise.resolve();
	}
	return new Promise((take) => loads.queue.push(take));
}

function free(loads: Loads): void {
	const next = loads.queue.shift();
	if (next) next();
	else loads.active--;
}

const loading = new WeakMap<QueryClient, Map<string, Loads>>();

function loadsOf(client: QueryClient, hash: string, generation: number): Loads {
	const all = loading.get(client) ?? new Map<string, Loads>();
	loading.set(client, all);
	const current = all.get(hash);
	if (current?.generation === generation) return current;
	current?.controller.abort();
	const fresh: Loads = {
		generation,
		controller: new AbortController(),
		running: new Map(),
		failedAt: new Map(),
		active: 0,
		queue: [],
		wanted: new Set(),
	};
	all.set(hash, fresh);
	return fresh;
}

function retire(client: QueryClient, hash: string): void {
	const all = loading.get(client);
	all?.get(hash)?.controller.abort();
	all?.delete(hash);
}

type Want = { pages: readonly number[]; extend: false } | { extend: true };

function ask(
	client: QueryClient,
	read: Read<unknown>,
	want: Want,
): Promise<void> {
	const queryKey = read.options.queryKey as QueryKey;
	const state = client.getQueryData<WindowState>(queryKey);
	const page = read.page;
	if (!state || !page) return Promise.resolve();
	const pages = want.extend ? [state.reach] : want.pages;
	const shown = want.extend ? state.visible : want.pages;
	const loads = loadsOf(client, read.key, state.generation);
	if (!want.extend) loads.wanted = new Set(want.pages);
	const still = (at: number) => want.extend || loads.wanted.has(at);
	const land = (at: number, rows: readonly unknown[]) => {
		const now = client.getQueryData<WindowState>(queryKey);
		if (!now || now.generation !== state.generation) return;
		const placed = withPage(now, at, rows, shown);
		client.setQueryData(queryKey, {
			...placed,
			reach: want.extend ? Math.max(now.reach, at + 1) : now.reach,
			visible: shown,
		} satisfies WindowState);
	};
	return Promise.all(
		pages
			.filter((at) => at >= 0 && at * state.size < state.total)
			.map((at) => {
				const loaded = state.pages[at];
				if (loaded) {
					if (want.extend) land(at, loaded);
					return undefined;
				}
				const running = loads.running.get(at);
				if (running) return running;
				if (Date.now() - (loads.failedAt.get(at) ?? 0) < RETRY_AFTER) {
					return Promise.reject(new Error(`Page ${at} failed`));
				}
				const { signal } = loads.controller;
				const load = slot(loads)
					.then(async () => {
						try {
							if (signal.aborted || !still(at)) return undefined;
							return await page(at * state.size, signal);
						} finally {
							free(loads);
						}
					})
					.then((answer) => {
						if (!answer) return;
						loads.failedAt.delete(at);
						if (signal.aborted) return;
						const now = client.getQueryData<WindowState>(queryKey);
						if (!now || now.generation !== state.generation) return;
						if (
							answer.total !== now.total ||
							answer.offset !== at * now.size ||
							overlaps(now.pages, at, answer.data)
						) {
							void client.invalidateQueries({ queryKey, exact: true });
							return;
						}
						land(at, answer.data);
					})
					.catch((error: unknown) => {
						if (signal.aborted) return;
						loads.failedAt.set(at, Date.now());
						throw error;
					})
					.finally(() => loads.running.delete(at));
				loads.running.set(at, load);
				return load;
			}),
	).then(() => undefined);
}

/** Loads the pages of a window read a scroller shows that are not loaded, each once whoever asks, into the read's current answer, at most two at a time per read: a page still waiting for its turn when the scroller has moved past it is never asked, and a page that lands after the answer was replaced is dropped. */
export function ensurePages(
	client: QueryClient,
	read: Read<unknown>,
	pages: readonly number[],
): Promise<void> {
	return ask(client, read, { pages, extend: false });
}

/** Loads the page past a window read's reach and moves the reach over it, keeping every page below. */
export function extendWindow(
	client: QueryClient,
	read: Read<unknown>,
): Promise<void> {
	return ask(client, read, { extend: true });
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

const unique = (pages: readonly number[]) => [...new Set(pages)];

function windowRead(
	target: Procedure,
	input: unknown,
	how: ReadHow,
): Read<unknown> {
	const inputAt = (offset: number) =>
		input === skipToken ? skipToken : { ...(input as object), offset };
	const [route, keyed]: readonly unknown[] = target.queryKey({
		input: inputAt(0),
	});
	const options = keyed as Record<string, unknown>;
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
	const page = (offset: number, signal: AbortSignal): Promise<WindowPage> =>
		target.call(inputAt(offset), {
			signal,
			context: {
				[OPERATION_CONTEXT_SYMBOL]: {
					key: target.queryKey({ input: inputAt(offset) }),
					type: "query",
				},
			},
		}) as Promise<WindowPage>;
	return read(
		{
			queryKey,
			queryFn:
				input === skipToken
					? skipToken
					: async (context: QueryFunctionContext) => {
							retire(context.client, hashKey(context.queryKey));
							const previous = context.client.getQueryData<WindowState>(
								context.queryKey,
							);
							const first = await page(0, context.signal);
							const size = Math.max(first.data.length, 1);
							const last = Math.ceil(first.total / size);
							const same = previous?.size === size;
							const reach = same ? Math.min(previous.reach, last) : 1;
							const visible = same
								? previous.visible.filter((p) => p < last)
								: [];
							const rest = unique([
								...visible,
								...Array.from({ length: reach }, (_, p) => p),
							]).filter((p) => p > 0 && p < last);
							const answers = await Promise.all(
								rest.map((p) => page(p * size, context.signal)),
							);
							const pages: Record<number, readonly unknown[]> = {
								0: first.data,
							};
							answers.forEach((answer, at) => {
								const p = rest[at] as number;
								if (
									answer.total !== first.total ||
									overlaps(pages, p, answer.data)
								) {
									throw new Error("The list changed while it loaded.");
								}
								pages[p] = answer.data;
							});
							return {
								total: first.total,
								size,
								pages,
								reach: Math.max(reach, 1),
								visible,
								generation: (previous?.generation ?? 0) + 1,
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
