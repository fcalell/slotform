import type {
	QueryObserverResult,
	UseInfiniteQueryOptions,
	UseQueryOptions,
} from "@tanstack/react-query";
import { isPlain, stable } from "./plain.ts";
import { createStore } from "./store.ts";
import type { Words } from "./tokens.ts";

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

/** What a read's query answers, as TanStack Query observes it. */
export type ReadAnswer = Pick<
	QueryObserverResult<unknown, unknown>,
	| "status"
	| "fetchStatus"
	| "isEnabled"
	| "isPlaceholderData"
	| "isRefetchError"
	| "error"
	| "data"
>;

export type ReadResult = Omit<ReadAnswer, "data"> & {
	hasNextPage?: boolean;
	streamed?: boolean;
	fetchingMore?: boolean;
};

export type ReadPhase = "idle" | "waiting" | "ready" | "failed" | "missing";

export interface ReadState {
	phase: ReadPhase;
	busy: boolean;
	stale: boolean;
	more: boolean;
	streaming: boolean;
	paused: boolean;
}

export function readState(
	r: ReadResult,
	isMissing: (error: unknown) => boolean,
): ReadState {
	const real =
		r.status === "error"
			? r.isRefetchError
			: r.status === "success" && !r.isPlaceholderData;
	let phase: ReadPhase;
	if (real) phase = "ready";
	else if (r.status === "error")
		phase = isMissing(r.error) ? "missing" : "failed";
	else phase = r.isEnabled ? "waiting" : "idle";
	const fetching = r.fetchStatus === "fetching";
	const streaming = real && fetching && r.streamed === true;
	return {
		phase,
		busy:
			fetching &&
			!r.fetchingMore &&
			phase !== "waiting" &&
			phase !== "idle" &&
			!streaming,
		stale: real && r.status === "error",
		more: real && r.hasNextPage === true,
		streaming,
		paused: r.fetchStatus === "paused",
	};
}

export interface Held {
	drawn?: { painted: boolean; value: unknown; more?: boolean };
	reads?: {
		result: ReadResult;
		missing: (e: unknown) => boolean;
		held: boolean;
	}[];
}

export type FrameShape =
	| "ready"
	| "waiting"
	| "still"
	| "empty"
	| "failed"
	| "missing";

export interface FrameState {
	shape: FrameShape;
	count: number | undefined;
	busy: boolean;
	stale: boolean;
	paused: boolean;
}

export function frameOf(held: Held): FrameState {
	const reads = held.reads ?? [];
	const all = reads.map((r) => readState(r.result, r.missing));
	const states = all.filter((_, i) => reads[i]?.held);
	const busy = states.some((s) => s.busy);
	const stale = states.some((s) => s.stale);
	const paused = states.some((s) => s.paused);
	const ended = all.map((s) => s.phase).find(isEnded);
	if (ended) {
		return {
			shape: ended,
			count: undefined,
			busy,
			stale,
			paused,
		};
	}
	if (!held.drawn) {
		return { shape: "ready", count: undefined, busy, stale, paused };
	}
	if (held.drawn.painted) {
		return {
			shape: all.some((s) => s.phase === "idle" || s.paused)
				? "still"
				: "waiting",
			count: undefined,
			busy: false,
			stale: false,
			paused,
		};
	}
	const v = held.drawn.value;
	const more = held.drawn.more === true;
	const length = Array.isArray(v) ? v.length : undefined;
	return {
		shape: (v == null || length === 0) && !more ? "empty" : "ready",
		count: more ? undefined : length,
		busy,
		stale,
		paused,
	};
}

export type TurnForm =
	| "none"
	| "waiting"
	| "writing"
	| "written"
	| "stopped"
	| "failed";

export function turnOf(held: Held): { form: TurnForm; value: unknown } {
	const value = held.drawn?.painted ? undefined : held.drawn?.value;
	const written = value != null && value !== "";
	const root = held.reads?.[0];
	const s = root && readState(root.result, root.missing);
	const holds = root?.held ?? true;
	if (s?.phase === "waiting") {
		return { form: holds ? "waiting" : "none", value };
	}
	if (isEnded(s?.phase)) {
		if (holds) return { form: written ? "stopped" : "failed", value };
		return { form: written ? "written" : "none", value };
	}
	if (s?.stale && holds) {
		return { form: written ? "stopped" : "failed", value };
	}
	if (!written) return { form: "none", value };
	return { form: s?.streaming ? "writing" : "written", value };
}

export function endedReason(words: Words, phase?: string): string | undefined {
	return isEnded(phase) ? endedSentence(words, phase) : undefined;
}

/** Whether a frame's `shape` or a selection's `phase` says its read ended: failed, or missing. */
export function isEnded<F extends string | undefined>(
	shape: F,
): shape is F & ("failed" | "missing") {
	return shape === "failed" || shape === "missing";
}

/** The sentence a failed or missing row says under its label. */
export function endedSentence(words: Words, ended: "failed" | "missing") {
	return ended === "failed" ? words.readFailed : words.missing;
}

const SELECTION = Symbol.for("@slotform/ui-core/selection");
const STAND_IN = Symbol.for("@slotform/ui-core/stand-in");

const WAITING_CHAR = "\uE000";

export interface Selection<T> {
	/** @internal */ readonly [SELECTION]: {
		readonly reads: readonly Read<unknown>[];
		readonly quiet: readonly boolean[];
		readonly pick: (data: readonly unknown[], real: readonly boolean[]) => T;
	};
	at<U>(fn: (value: T) => U): Selection<U>;
	/** Real data when its reads have it, `fallback` in every other state (waiting, idle, paused, failed, missing). */
	or<F>(fallback: F): Selection<T | F>;
}

export type ReadKind = "query" | "pages" | "window" | "stream";

/** The input of a paginated read less what pages it and orders it (`cursor`, `offset`, `limit`, `sort`): what a selection over the read names. */
export type QueryOf<I> = I extends object
	? Omit<I, "cursor" | "offset" | "limit" | "sort">
	: never;

/** The order a read of a procedure that declares `sort` can be given: the columns it names and the read in that order. */
export interface Sorting<T, Q> {
	readonly columns: readonly string[];
	readonly by: (
		sort: { column: string; direction: "asc" | "desc" } | undefined,
	) => Read<T, Q>;
}

export interface Read<T, Q = unknown> extends Selection<T> {
	readonly key: string;
	readonly options: ReadOptions;
	readonly missing: (error: unknown) => boolean;
	readonly kind: ReadKind;
	/** A paginated read's query: its input less the paging and the sort. */
	readonly query?: Q;
	/** Present when the procedure declares `sort`: a Table over the read sends its header sort through the input. */
	readonly sorting?: Sorting<T, Q>;
	/** A window read's page at an offset, which `ensurePages` and `extend` load, abandoned once the signal aborts. */
	readonly page?: (offset: number, signal: AbortSignal) => Promise<WindowPage>;
}

export interface ReadHow<T = unknown, Q = unknown> {
	missing?: (error: unknown) => boolean;
	kind?: ReadKind;
	query?: Q;
	sorting?: Sorting<T, Q>;
	page?: (offset: number, signal: AbortSignal) => Promise<WindowPage>;
}

export interface WindowPage {
	data: readonly unknown[];
	total: number;
	offset: number;
}

export interface WindowState {
	total: number;
	size: number;
	pages: Readonly<Record<number, readonly unknown[]>>;
	/** The pages a collection drawing from the start has shown ("Show more"): every page below it stays loaded, whatever a scroller asked for since. */
	reach: number;
	/** The pages the scroller last showed, refreshed with the first page and the reach. */
	visible: readonly number[];
	/** Which answer of the query the pages belong to: a page asked of an earlier answer is never kept. */
	generation: number;
}

export type Datum<T> = T | Selection<T>;

/** `T` whose props named `K` (on it, on each member of a list, and on the `options` of a group) may each be a selection. */
export type Lifted<T, K extends string> = T extends readonly (infer E)[]
	? readonly Lifted<E, K>[]
	: T extends (...args: never[]) => unknown
		? T
		: T extends object
			? {
					[P in keyof T]: P extends K
						? T[P] | Selection<T[P]>
						: P extends "options"
							? Lifted<T[P], K>
							: T[P];
				}
			: T;

/** A data prop whose text props may be selections too: a constant, a selection of the whole, or a constant with selections in its `K` props (an act's `blocked`, an option's `description`). */
export type Fielded<T, K extends string> = Datum<T> | Lifted<T, K>;

function walk(
	value: unknown,
	keys: readonly string[],
	nesting: string | undefined,
	take: (found: Selection<unknown>) => unknown,
): unknown {
	if (Array.isArray(value)) {
		let changed = false;
		const out = value.map((one) => {
			const next = walk(one, keys, nesting, take);
			if (next !== one) changed = true;
			return next;
		});
		return changed ? out : value;
	}
	if (!isPlain(value) || isSelection(value)) return value;
	let out: Record<string, unknown> | undefined;
	for (const key of Object.keys(value)) {
		const field = value[key];
		const next =
			keys.includes(key) && isSelection(field)
				? take(field)
				: key === nesting && Array.isArray(field)
					? walk(field, keys, nesting, take)
					: field;
		if (next !== field) {
			out ??= { ...value };
			out[key] = next;
		}
	}
	return out ?? value;
}

const lifts = new WeakMap<object, Map<string, unknown>>();

/** A data prop made whole: a constant (or a list of them) whose `keys` props hold selections becomes one selection of the constant with each prop's value in its place, so a host that draws a `Datum` draws the prop's read as it draws the whole thing's (painted, inert, while a read waits; failed or missing, the act blocked with the sentence). */
export function lift<T, K extends string>(
	value: Fielded<T, K>,
	keys: readonly K[],
	nesting?: string,
): Datum<T>;
export function lift<T, K extends string>(
	value: Fielded<T, K> | undefined,
	keys: readonly K[],
	nesting?: string,
): Datum<T> | undefined;
export function lift<T, K extends string>(
	value: Fielded<T, K> | undefined,
	keys: readonly K[],
	nesting?: string,
): Datum<T> | undefined {
	if (typeof value !== "object" || value === null || isSelection(value)) {
		return value as Datum<T> | undefined;
	}
	const id = `${keys.join(",")}/${nesting ?? ""}`;
	const held = lifts.get(value)?.get(id);
	if (held !== undefined) return held as Datum<T>;
	const found: Selection<unknown>[] = [];
	walk(value, keys, nesting, (one) => {
		found.push(one);
		return one;
	});
	const made =
		found.length === 0
			? value
			: combine(found, (...values) => {
					let at = 0;
					return walk(value, keys, nesting, () => values[at++]);
				});
	const cache = lifts.get(value) ?? new Map<string, unknown>();
	cache.set(id, made);
	lifts.set(value, cache);
	return made as Datum<T>;
}

export type DrawnPhase = "waiting" | "still" | "failed" | "missing";
export type Drawn<T> =
	| { readonly painted: false; readonly value: T }
	| {
			readonly painted: true;
			readonly value: unknown;
			readonly phase: DrawnPhase;
	  };

export function paints(drawn: Drawn<unknown>): boolean {
	return (
		drawn.painted && (drawn.phase === "waiting" || drawn.phase === "still")
	);
}

export function shownText(
	drawn: Drawn<string | undefined>,
): { painted: true } | { painted: false; text: string } | undefined {
	if (paints(drawn)) return { painted: true };
	if (drawn.painted || !drawn.value) return undefined;
	return { painted: false, text: drawn.value };
}

const NO_KEYS = new Set(["then", "toJSON", "$$typeof"]);

const WALK_LIMIT = 10_000;
let depth = 0;
let steps = 0;

function bounded<T>(run: () => T): T {
	if (depth === 0) steps = 0;
	depth++;
	try {
		return run();
	} finally {
		depth--;
	}
}

function step(): void {
	if (depth > 0 && ++steps > WALK_LIMIT)
		throw new Error(
			`a selector read the stand-in more than ${WALK_LIMIT} times: a walk that follows a key which is always there never ends, so bound it (a counter, or the real data's own end)`,
		);
}
const emptyIterator = function* () {};
const toPrimitive = (hint: string) => (hint === "string" ? WAITING_CHAR : 0);

const P: unknown = new Proxy(() => P, {
	get(_, key) {
		if (key === STAND_IN) return true;
		step();
		if (key === Symbol.toPrimitive) return toPrimitive;
		if (key === Symbol.iterator) return emptyIterator;
		if (typeof key === "symbol" || NO_KEYS.has(key)) return undefined;
		return P;
	},
	apply: () => P,
	has: () => true,
	ownKeys: () => [],
	set: () => false,
	defineProperty: () => false,
	deleteProperty: () => false,
});

export function isStandIn(v: unknown): boolean {
	return (
		v === P || v === S || (typeof v === "string" && v.includes(WAITING_CHAR))
	);
}

export const placeholderData = (): unknown => P;
export const heldStandIn = (): unknown => P;

type Each = (value: unknown, index: number, list: unknown) => unknown;
const SAMPLE_LIST: Record<string, (fn?: unknown) => unknown> = {
	map: (fn) => [(fn as Each)(S, 0, S)],
	flatMap: (fn) => [(fn as Each)(S, 0, S)].flat(),
	find: () => S,
	filter: () => S,
	slice: () => S,
	sort: () => S,
	toSorted: () => S,
	reverse: () => S,
	concat: () => S,
};
const sampleIterator = function* () {
	yield S;
};
const S: unknown = new Proxy(() => S, {
	get(_, key) {
		if (key === STAND_IN) return true;
		step();
		if (key === Symbol.toPrimitive) return toPrimitive;
		if (key === Symbol.iterator) return sampleIterator;
		if (typeof key === "symbol" || NO_KEYS.has(key)) return undefined;
		return SAMPLE_LIST[key] ?? S;
	},
	apply: () => S,
	has: () => true,
	ownKeys: () => [],
	set: () => false,
	defineProperty: () => false,
	deleteProperty: () => false,
});

export function sampleOf<T>(
	v: Selection<readonly T[]>,
): Exclude<T, undefined> | undefined {
	const { reads, pick } = v[SELECTION];
	if (reads.length !== 1) return undefined;
	try {
		const value: unknown = bounded(() => pick([S], [false]));
		if (!Array.isArray(value) || value.length !== 1) return undefined;
		const [one] = value;
		if (one === undefined || one === null || isStandIn(one)) return undefined;
		return slotted(one) as Exclude<T, undefined>;
	} catch {
		return undefined;
	}
}

function slotted(v: unknown): unknown {
	if (isStandIn(v)) return "";
	if (Array.isArray(v)) return v.map(slotted);
	if (isPlain(v))
		return Object.fromEntries(
			Object.entries(v).map(([key, value]) => [key, slotted(value)]),
		);
	return v;
}

export function isSelection(v: unknown): v is Selection<unknown> {
	return typeof v === "object" && v !== null && SELECTION in v;
}

function guarded<T>(data: readonly unknown[], run: () => T): T {
	try {
		return bounded(run);
	} catch (error) {
		if (!data.some(isStandIn)) throw error;
		return P as T;
	}
}

const SELECTION_PROTOTYPE = {};

function selection<T>(
	reads: readonly Read<unknown>[],
	quiet: readonly boolean[],
	pick: (data: readonly unknown[], real: readonly boolean[]) => T,
): Selection<T> {
	return Object.assign(Object.create(SELECTION_PROTOTYPE) as Selection<T>, {
		[SELECTION]: { reads, quiet, pick },
		at: (fn) =>
			selection(reads, quiet, (data, real) =>
				guarded(data, () => fn(pick(data, real))),
			),
		or: (fallback) =>
			selection(
				reads,
				reads.map(() => true),
				(data, real) => (real.every(Boolean) ? pick(data, real) : fallback),
			),
	} satisfies Partial<Selection<T>>);
}

export type Page = { data: unknown[]; nextCursor: string | null };
type Pages = { pages: readonly Page[] };

const isWindowState = (data: unknown): data is WindowState =>
	!Array.isArray((data as Pages).pages);

export function moreOf(data: unknown): boolean {
	if (data === undefined || isStandIn(data)) return false;
	if (isWindowState(data)) return data.reach * data.size < data.total;
	const last = (data as Pages).pages.at(-1);
	return last !== undefined && last.nextCursor != null;
}

function flatten(data: unknown): unknown {
	if (data === undefined || isStandIn(data)) return data;
	if (isWindowState(data)) {
		return Array.from({ length: data.reach }, (_, page) => [
			...(data.pages[page] ?? []),
		]).flat();
	}
	return (data as Pages).pages.flatMap((page) => page.data);
}

const pages = (kind: ReadKind) => kind === "pages" || kind === "window";

/** Whether two queries are one: a selection over a query holds only while the read still answers it. */
export function sameQuery(a: unknown, b: unknown): boolean {
	return stable([a ?? null]) === stable([b ?? null]);
}

export function combine<const S extends readonly Selection<unknown>[], R>(
	selections: S,
	fn: (
		...values: {
			-readonly [K in keyof S]: S[K] extends Selection<infer T> ? T : never;
		}
	) => R,
): Selection<R> {
	const parts = selections.map((s) => s[SELECTION]);
	return selection(
		parts.flatMap((p) => p.reads),
		parts.flatMap((p) => p.quiet),
		(data, real) =>
			guarded(data, () => {
				let from = 0;
				const values = parts.map((p) => {
					const to = from + p.reads.length;
					const value = p.pick(data.slice(from, to), real.slice(from, to));
					from = to;
					return value;
				});
				return fn(...(values as never));
			}),
	);
}

export type SortSchema = Readonly<
	Record<string, { readonly input: object | null } | undefined>
>;

export interface Observed {
	read: Read<unknown>;
	standIn?: () => unknown;
	silent?: boolean;
}

const isReal = (r: ReadAnswer) => !r.isPlaceholderData && r.data !== undefined;

function phaseOf(r: ReadAnswer, read: Read<unknown>): DrawnPhase {
	if (r.status === "error") return read.missing(r.error) ? "missing" : "failed";
	return !r.isEnabled || r.fetchStatus === "paused" ? "still" : "waiting";
}

export function planSelections(values: readonly unknown[]): {
	reads: readonly Read<unknown>[];
	painted: readonly Read<unknown>[];
	queries: (standIn: () => unknown) => Observed[];
	draw: (results: readonly ReadAnswer[]) => readonly Drawn<unknown>[];
} {
	const reads: Read<unknown>[] = [];
	const slots = new Map<string, number>();
	const slotOf = (r: Read<unknown>) => {
		let slot = slots.get(r.key);
		if (slot === undefined) slot = reads.push(r) - 1;
		slots.set(r.key, slot);
		return slot;
	};
	const plan = values.map((v) =>
		isSelection(v)
			? { ...v[SELECTION], at: v[SELECTION].reads.map(slotOf) }
			: null,
	);
	const plain = new Set(
		plan.flatMap((p) => p?.at.filter((_, k) => !p.quiet[k]) ?? []),
	);

	return {
		reads,
		painted: reads.filter((_, slot) => plain.has(slot)),
		queries: (standIn) =>
			reads.map((read, slot) =>
				plain.has(slot) ? { read, standIn } : { read },
			),
		draw: (results) =>
			values.map((value, i) => {
				const p = plan[i];
				if (!p) return { painted: false, value };
				const inputs = p.at.map((slot) => results[slot] as ReadAnswer);
				const real = inputs.map(isReal);
				const open = inputs.flatMap((_, k) =>
					p.quiet[k] || real[k] ? [] : [k],
				);
				if (open.length === 0) {
					return {
						painted: false,
						value: p.pick(
							inputs.map((r) => r.data),
							real,
						),
					};
				}
				const phases = open.map((k) =>
					phaseOf(inputs[k] as ReadAnswer, p.reads[k] as Read<unknown>),
				);
				const ended = phases.find(isEnded);
				return {
					painted: true,
					phase: ended ?? (phases.includes("still") ? "still" : "waiting"),
					value:
						p.pick(
							inputs.map((r) => r.data ?? P),
							real,
						) ?? P,
				};
			}),
	};
}

export function isRead(v: unknown): v is Read<unknown> {
	return isSelection(v) && v[SELECTION].reads[0] === v;
}

export function planFrame<S>(
	selection: Selection<unknown> | undefined,
	derive: (held: Held) => S,
	query: (read: Read<unknown>) => { fetchMore?: boolean } | undefined,
	enclosing: Holds,
): {
	queries: Observed[];
	held: Read<unknown> | undefined;
	extra: readonly Read<unknown>[];
	combine: (results: readonly ReadAnswer[]) => S;
} {
	const plan = planSelections(selection === undefined ? [] : [selection]);
	const [held, ...extra] = plan.painted.filter((r) => !enclosing.has(r.key));
	return {
		queries: plan.queries(heldStandIn),
		held,
		extra,
		combine: (results) => {
			const reads = plan.reads.flatMap((r, i) => {
				const result = results[i];
				if (!plan.painted.includes(r) || !result) return [];
				const forward = r.kind === "pages" && query(r)?.fetchMore === true;
				const nextFailed =
					forward && result.status === "error" && result.isRefetchError;
				return [
					{
						result: {
							...result,
							...(nextFailed && {
								status: "success" as const,
								isRefetchError: false,
								error: null,
							}),
							streamed: r.kind === "stream",
							hasNextPage: pages(r.kind) && moreOf(result.data),
							fetchingMore: forward && result.fetchStatus === "fetching",
						},
						missing: r.missing,
						held: r === held,
					},
				];
			});
			return derive({
				...(selection !== undefined && {
					drawn: {
						...(plan.draw(results)[0] as Drawn<unknown>),
						more: plan.painted.some(
							(r) =>
								pages(r.kind) && moreOf(results[plan.reads.indexOf(r)]?.data),
						),
					},
				}),
				reads,
			});
		},
	};
}

export function pagesOf(v: unknown): Read<unknown> | undefined {
	if (!isSelection(v)) return undefined;
	const reads = v[SELECTION].reads;
	const only = reads.length === 1 ? reads[0] : undefined;
	return only && pages(only.kind) ? only : undefined;
}

export function windowOf(v: unknown): Read<unknown> | undefined {
	return isRead(v) && v.kind === "window" ? v : undefined;
}

export function readsOf(v: unknown): readonly Read<unknown>[] {
	return isSelection(v) ? v[SELECTION].reads : [];
}

export function readKey(v: unknown): string | undefined {
	return isSelection(v)
		? v[SELECTION].reads.map((r) => r.key).join("|")
		: undefined;
}

export const dev = () => process.env.NODE_ENV !== "production";

export type Holds = ReadonlySet<string>;

export const NO_HOLDS: Holds = new Set();

const interned = new Map<string, Holds>();
const INTERNED_MAX = 256;

export function holdsOf(
	enclosing: Holds,
	held: Read<unknown> | undefined,
): Holds {
	if (!held) return enclosing;
	const keys = [...enclosing, held.key];
	const id = keys.join("|");
	let holds = interned.get(id);
	if (!holds) {
		if (interned.size >= INTERNED_MAX) interned.clear();
		holds = new Set(keys);
		interned.set(id, holds);
	}
	return holds;
}

export interface Flags {
	take: (hash: string, id: string) => () => void;
	flags: (hash: string, id: string) => boolean;
	subscribe: (listener: () => void) => () => void;
}

export function createFlags(): Flags {
	const held = new Map<string, string[]>();
	const takers = createStore(held);
	return {
		take: (hash, id) => {
			const list = held.get(hash) ?? [];
			list.push(id);
			held.set(hash, list);
			takers.emit();
			return () => {
				const left = (held.get(hash) ?? []).filter((taker) => taker !== id);
				if (left.length === 0) held.delete(hash);
				else held.set(hash, left);
				takers.emit();
			};
		},
		flags: (hash, id) => held.get(hash)?.[0] === id,
		subscribe: takers.subscribe,
	};
}

export function holdReads(reads: readonly Read<unknown>[]): void {
	if (!dev()) return;
	const keys = reads.map((r) => r.key);
	for (const key of keys.slice(1)) {
		console.error(
			`A frame holds one read, and this one has a second: ${keys[0]} and ${key}. Give each read its own Pane, Section, Sheet or Form, or use \`or\` for a read that only names or orders.`,
		);
	}
}

export function readOf<T, Q = unknown>(
	options: ReadOptions,
	key: string,
	how: ReadHow<T, Q> & { missing: (error: unknown) => boolean },
): Read<T, Q> {
	const kind = how.kind ?? "query";
	const reads: Read<unknown>[] = [];
	const self: Read<T, Q> = Object.assign(
		selection<T>(
			reads,
			[false],
			(data) => (pages(kind) ? flatten(data[0]) : data[0]) as T,
		),
		{
			options,
			key,
			missing: how.missing,
			kind,
			query: how.query,
			sorting: how.sorting,
			page: how.page,
		},
	);
	reads.push(self);
	return self;
}

export interface More {
	next: boolean;
	fetching: boolean;
	failed: boolean;
	fetch: () => Promise<unknown>;
}

export function fetchesMore(more: More, wanted: boolean): boolean {
	return wanted && more.next && !more.fetching && !more.failed;
}

/** A window read's rows as a view can mount them. */
export interface WindowView {
	/** The rows the filter matches: the scroller's length. */
	total: number;
	/** Rows per page. */
	size: number;
	/** `total` long, the rows loaded in their places and holes elsewhere (read them by index, or `forEach` to skip the holes). */
	rows: readonly unknown[];
	/** These are the previous query's rows, kept drawn until the new query's first page lands. */
	kept: boolean;
	/** Loads the pages numbered (those not loaded, each once); rejects when one failed. */
	ensure: (pages: readonly number[]) => Promise<void>;
}
