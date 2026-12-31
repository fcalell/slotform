import { isMissing } from "@slotform/api/client";
import {
	dev,
	type Observed,
	type Query,
	type QueryHow,
	type QueryKind,
	queryOf,
	type ReadOptions,
	type WindowPage,
	type WindowState,
} from "@slotform/ui-core/read";
import type {
	Query as CachedQuery,
	InfiniteData,
	QueryCache,
	QueryClient,
	QueryFunction,
	QueryFunctionContext,
	QueryKey,
	QueryMeta,
	SkipToken,
	UseInfiniteQueryOptions,
	UseQueryOptions,
} from "@tanstack/react-query";
import {
	hashKey,
	InfiniteQueryObserver,
	isCancelledError,
	onlineManager,
	skipToken,
} from "@tanstack/react-query";
import { refusalOf, retries } from "./acts.ts";

const WINDOW_PAGES = 24;
const PAGE_REQUESTS = 2;
const STREAM_CHUNKS = 10_000;
const STREAM_BYTES = 4 * 1024 * 1024;
const STREAM_EVERY = 50;
const STREAM_WAITING = 64 * 1024;

const idOf = (row: unknown): unknown =>
	typeof row === "object" && row !== null ? Reflect.get(row, "id") : undefined;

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
	failed: Set<number>;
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
		failed: new Set(),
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

type Want =
	| { pages: readonly number[]; again: boolean; extend: false }
	| { extend: true };

function ask(
	client: QueryClient,
	read: Query<unknown>,
	want: Want,
): Promise<void> {
	const queryKey = read.options.queryKey as QueryKey;
	const state = client.getQueryData<WindowState>(queryKey);
	const page = read.page;
	if (!state || !page) return Promise.resolve();
	const pages = want.extend ? [state.reach] : want.pages;
	const shown = want.extend ? state.visible : want.pages;
	const loads = loadsOf(client, read.key, state.generation);
	if (want.extend) loads.failed.delete(state.reach);
	else {
		loads.wanted = new Set(want.pages);
		for (const at of loads.failed)
			if (want.again || !loads.wanted.has(at)) loads.failed.delete(at);
	}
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
				if (loads.failed.has(at)) {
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
						loads.failed.add(at);
						throw error;
					})
					.finally(() => loads.running.delete(at));
				loads.running.set(at, load);
				return load;
			}),
	).then(() => undefined);
}

/** Loads the pages of a window read a scroller shows that are not loaded, each once whoever asks, into the read's current answer, at most two at a time per read: a page still waiting for its turn when the scroller has moved past it is never asked, and a page that lands after the answer was replaced is dropped. A page that failed is asked again once the scroller leaves it and comes back, or `again` (its Retry). */
export function ensurePages(
	client: QueryClient,
	read: Query<unknown>,
	pages: readonly number[],
	again = false,
): Promise<void> {
	return ask(client, read, { pages, again, extend: false });
}

/** Loads the page past a window read's reach and moves the reach over it, keeping every page below. */
export function extendWindow(
	client: QueryClient,
	read: Query<unknown>,
): Promise<void> {
	return ask(client, read, { extend: true });
}

type QueryOptionsOf = UseQueryOptions<unknown, unknown, unknown, QueryKey>;

type PagesOptionsOf = UseInfiniteQueryOptions<
	unknown,
	unknown,
	InfiniteData<unknown>,
	QueryKey,
	unknown
>;

/** A read's options as `read()` made them: a query's, which a pages read's are too by key and function. */
export function queryOptionsOf(read: Query<unknown>): QueryOptionsOf {
	return read.options as QueryOptionsOf;
}

/** Asks a read now, whatever the cache holds, and asks it again where the cache dropped it on the way, as it does when the reader's rights change. */
export async function askNow<T>(
	client: QueryClient,
	read: Query<T>,
): Promise<T> {
	const options = { ...queryOptionsOf(read), staleTime: 0 };
	for (;;) {
		try {
			return (await client.fetchQuery(options)) as T;
		} catch (error) {
			if (!isCancelledError(error) || !error.silent) throw error;
		}
	}
}

/** A pages read's options as `read()` made them, infinite-query options. */
export function pagesOptionsOf(read: Query<unknown>): PagesOptionsOf {
	if (read.kind !== "pages") {
		throw new Error(`The read ${read.key} is not a pages read.`);
	}
	return read.options as PagesOptionsOf;
}

/** Loads the next page of a pages read that has its first, and reads it again from the start where the server refused the cursor as stale. A page that failed is the read's own state, never a rejection. */
export async function fetchNext(
	client: QueryClient,
	read: Query<unknown>,
): Promise<void> {
	const observer = new InfiniteQueryObserver(client, pagesOptionsOf(read));
	const { error } = await observer.fetchNextPage();
	if (refusalOf(error)?.reason !== "stale") return;
	await client.resetQueries({
		queryKey: read.options.queryKey,
		exact: true,
	});
}

/** The options a read is observed with: its own, its observer's `role` in its `meta`, and redrawing nothing where only mounted. */
export function observedOptions(observed: Observed): QueryOptionsOf {
	const options = queryOptionsOf(observed.read);
	return {
		...options,
		...(observed.role && { meta: { ...options.meta, role: observed.role } }),
		...(observed.silent && { notifyOnChangeProps: [] }),
	};
}

export const isStreamQuery = (query: { meta?: Record<string, unknown> }) =>
	query.meta?.stream === true;

/** A stream read: `stop` ends the run in flight, whose query lands success with the data so far, and resolves with that data; with no run in flight it resolves with `undefined`. */
export interface StreamRead<T, Q = unknown> extends Query<T, Q> {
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
	how: QueryHow<T, Q> & { kind: "stream" },
): StreamRead<T, Q>;
export function read<P, E = unknown, Q = unknown, C = unknown>(
	options: UseInfiniteQueryOptions<P, E, InfiniteData<P, C>, QueryKey, C>,
	how: QueryHow<unknown, Q> & { kind: "pages" },
): Query<unknown, Q>;
export function read<T, E = unknown, Q = unknown>(
	options: UseQueryOptions<T, E, T, QueryKey>,
	how?: QueryHow<T, Q> & { kind?: Exclude<QueryKind, "pages"> },
): Query<T, Q>;
export function read<T, E = unknown, Q = unknown>(
	options:
		| UseQueryOptions<T, E, T, QueryKey>
		| UseInfiniteQueryOptions<T, E, InfiniteData<T>, QueryKey, unknown>,
	how: QueryHow<T, Q> = {},
): Query<T, Q> | StreamRead<T, Q> {
	const kind = how.kind ?? "query";
	const bound = <O extends ReadOptions>(readOptions: O) =>
		queryOf<T, Q>(readOptions, hashKey(readOptions.queryKey), {
			...how,
			kind,
			missing: how.missing ?? isMissing,
		});
	if (kind === "pages")
		return bound({
			...options,
			_type: "infinite" as const,
			queryFn: currentAnswer(options.queryFn as QueryFunction),
		});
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
	return bound({ ...options, queryFn: currentAnswer(queryFn) });
}

const affected = new WeakMap<CachedQuery, number>();

/** Notes that a write or a live change reached what the queries read: a first answer asked before it is not taken. */
export function noteAffected(queries: readonly CachedQuery[]): void {
	for (const query of queries)
		affected.set(query, (affected.get(query) ?? 0) + 1);
}

function currentAnswer<T>(
	queryFn: QueryFunction<T, QueryKey> | SkipToken | undefined,
): QueryFunction<T, QueryKey> | SkipToken | undefined {
	if (typeof queryFn !== "function") return queryFn;
	return async (context) => {
		const query = context.client
			.getQueryCache()
			.find({ queryKey: context.queryKey, exact: true });
		for (;;) {
			const at = query && affected.get(query);
			const answer = await queryFn(context);
			if (
				query === undefined ||
				query.state.data !== undefined ||
				affected.get(query) === at
			)
				return answer;
		}
	};
}

const sizes = new WeakMap<object, number>();
const encoder = new TextEncoder();

function sizeOf(chunk: unknown): number {
	if (typeof chunk === "string") return encoder.encode(chunk).byteLength;
	const object = typeof chunk === "object" && chunk !== null;
	const known = object ? sizes.get(chunk) : undefined;
	if (known !== undefined) return known;
	const size = encoder.encode(JSON.stringify(chunk)).byteLength;
	if (object) sizes.set(chunk, size);
	return size;
}

/** The chunks a stream answered with, the latest `STREAM_CHUNKS` of them within `STREAM_BYTES`: the oldest go first. */
export function latestChunks(
	held: readonly unknown[],
	arrived: readonly unknown[],
): readonly unknown[] {
	const all = [...held, ...arrived].slice(-STREAM_CHUNKS);
	let bytes = 0;
	let from = all.length;
	while (from > 0) {
		bytes += sizeOf(all[from - 1]);
		if (bytes > STREAM_BYTES) break;
		from--;
	}
	return from === 0 ? all : all.slice(from);
}

type StreamSource<C> = (
	signal: AbortSignal,
	again: () => void,
) => AsyncIterable<C> | Promise<AsyncIterable<C>>;

async function streamed<C, T>(
	context: QueryFunctionContext<QueryKey>,
	open: StreamSource<C>,
	reducer: (value: T, chunks: readonly C[]) => T,
	initialValue: T,
): Promise<T> {
	const { client, queryKey, signal } = context;
	const query = client.getQueryCache().find({ queryKey, exact: true });
	if (query && query.state.data !== undefined)
		query.setState({ status: "pending", data: undefined, error: null });
	let value = initialValue;
	let waiting: C[] = [];
	let bytes = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;
	const land = () => {
		clearTimeout(timer);
		timer = undefined;
		if (waiting.length === 0) return;
		value = reducer(value, waiting);
		waiting = [];
		bytes = 0;
		if (!signal.aborted) client.setQueryData(queryKey, value);
	};
	const again = () => {
		value = initialValue;
		waiting = [];
		bytes = 0;
	};
	try {
		for await (const chunk of await open(signal, again)) {
			if (signal.aborted) break;
			waiting.push(chunk);
			bytes += sizeOf(chunk);
			if (bytes >= STREAM_WAITING) land();
			else timer ??= setTimeout(land, STREAM_EVERY);
		}
	} catch (error) {
		if (!signal.aborted) {
			land();
			throw error;
		}
	} finally {
		clearTimeout(timer);
	}
	land();
	return value;
}

/** A stream read whose value folds the chunks of `stream` from `initialValue` through `reducer`, which takes the chunks that arrived since it last ran and bounds what it keeps; `skipToken` leaves it idle. A `stream` that starts over calls `again` first, which drops what was folded. `onDone` is called when the stream ends on its own, never after `stop` or a cancel. An operation that streams is read through `api` instead, which builds this read. */
export function streamRead<C, T>({
	queryKey,
	stream,
	reducer,
	initialValue,
	onDone,
	meta,
}: {
	queryKey: QueryKey;
	stream: StreamSource<C> | SkipToken;
	reducer: (value: T, chunks: readonly C[]) => T;
	initialValue: T;
	onDone?: () => void;
	meta?: UseQueryOptions<T>["meta"];
}): StreamRead<T> {
	return read<T>(
		{
			queryKey,
			...(meta && { meta }),
			queryFn:
				typeof stream !== "function"
					? skipToken
					: async (context) => {
							const value = await streamed(
								context,
								stream,
								reducer,
								initialValue,
							);
							if (!context.signal.aborted) onDone?.();
							return value;
						},
			staleTime: Number.POSITIVE_INFINITY,
			retry: false,
		},
		{ kind: "stream" },
	);
}

const unique = (pages: readonly number[]) => [...new Set(pages)];

async function inTurns<T, R>(
	items: readonly T[],
	run: (item: T) => Promise<R>,
): Promise<R[]> {
	const results: R[] = [];
	let next = 0;
	let failed = false;
	const turn = async (): Promise<void> => {
		while (!failed && next < items.length) {
			const at = next++;
			try {
				results[at] = await run(items[at] as T);
			} catch (error) {
				failed = true;
				throw error;
			}
		}
	};
	await Promise.all(
		Array.from({ length: Math.min(PAGE_REQUESTS, items.length) }, turn),
	);
	return results;
}

export function sameRows(
	held: QueryMeta | undefined,
	next: QueryMeta | undefined,
): boolean {
	return (
		next?.rows !== undefined &&
		next.rows === held?.rows &&
		next.lifetime !== "observed"
	);
}

/** A window read over a windowed query: `page` asks the rows at an offset, `waiting` while the read has no input yet, and `extra` carries the binding's declared meta and lifetime. */
export function windowRead(
	queryKey: readonly unknown[],
	waiting: boolean,
	page: (offset: number, signal: AbortSignal) => Promise<WindowPage>,
	how: QueryHow,
	extra: Pick<UseQueryOptions, "meta" | "gcTime" | "staleTime">,
): Query<unknown> {
	return read(
		{
			...extra,
			queryKey,
			queryFn: waiting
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
						const answers = await inTurns(rest, (p) =>
							page(p * size, context.signal),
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

const isObserved = (query: CachedQuery) => query.meta?.lifetime === "observed";

const maxAgeOf = (query: CachedQuery) =>
	typeof query.meta?.maxAge === "number" ? query.meta.maxAge : null;

const forget = (query: CachedQuery) =>
	query.setState({ data: undefined, dataUpdatedAt: 0, status: "pending" });

/** Clears the answer of every query whose declared lifetime is `observed` when a refresh of it fails, the connection drops or it grows older than its declared `maxAge`, and asks an expired one again while it is observed: such an answer serves only while it is current, so it never stands in as a stale copy. */
export function forgetObserved(client: QueryClient): () => void {
	const cache = client.getQueryCache();
	const expiries = new Map<string, ReturnType<typeof setTimeout>>();
	const unexpire = (hash: string) => {
		clearTimeout(expiries.get(hash));
		expiries.delete(hash);
	};
	const expire = (query: CachedQuery, maxAge: number) => {
		const answered = query.state.dataUpdatedAt;
		unexpire(query.queryHash);
		expiries.set(
			query.queryHash,
			setTimeout(
				() => {
					expiries.delete(query.queryHash);
					if (query.state.dataUpdatedAt !== answered) return;
					forget(query);
					if (query.isActive()) void query.fetch().catch(() => undefined);
				},
				Math.max(0, answered + maxAge - Date.now()),
			),
		);
	};
	const stopFailures = cache.subscribe((event) => {
		if (event.type === "removed") {
			unexpire(event.query.queryHash);
			return;
		}
		if (event.type !== "updated" || !isObserved(event.query)) return;
		const { query, action } = event;
		const maxAge = maxAgeOf(query);
		if (action.type === "success" && maxAge !== null) expire(query, maxAge);
		if (action.type !== "error" || query.state.data === undefined) return;
		unexpire(query.queryHash);
		query.setState({ data: undefined, dataUpdatedAt: 0 });
	});
	const stopOffline = onlineManager.subscribe((online) => {
		if (online) return;
		for (const query of cache.getAll()) {
			if (!isObserved(query) || query.state.data === undefined) continue;
			unexpire(query.queryHash);
			forget(query);
		}
	});
	return () => {
		stopFailures();
		stopOffline();
		for (const hash of [...expiries.keys()]) unexpire(hash);
	};
}

export function retryOnce(failures: number, error: unknown): boolean {
	return failures < 1 && retries(error);
}

export function watchUnheld(cache: QueryCache): () => void {
	if (!dev()) return () => {};
	const named = new Map<string, number>();
	const observes = (query: CachedQuery, role: Observed["role"]) =>
		query.observers.some((o) => o.options.meta?.role === role);
	const report = (query: CachedQuery) => {
		const key = query.queryHash;
		if (
			query.state.status !== "error" ||
			query.meta?.ambient === true ||
			query.state.data !== undefined ||
			!observes(query, "draws") ||
			observes(query, "holds") ||
			named.get(key) === query.state.errorUpdatedAt
		) {
			return;
		}
		named.set(key, query.state.errorUpdatedAt);
		console.error(
			`The read ${key} failed and no frame holds it, so its failure draws nowhere. Read it with \`useQuery\` and draw its failure.`,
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
