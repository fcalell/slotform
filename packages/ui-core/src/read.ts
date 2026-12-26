import { isPlain } from "./plain.ts";
import type { Words } from "./words.ts";

/** A read's options as its binding made them: their key is the read's identity, the rest only the binding reads. */
export interface ReadOptions {
	readonly queryKey: readonly unknown[];
}

/** What a read answers as the binding observes it. */
export interface ReadAnswer {
	status: "pending" | "error" | "success";
	fetchStatus: "fetching" | "paused" | "idle";
	isEnabled: boolean;
	isPlaceholderData: boolean;
	isRefetchError: boolean;
	error: unknown;
	data: unknown;
}

export type ReadPhase = "idle" | "waiting" | "ready" | "failed" | "missing";

export function readState(
	r: ReadAnswer,
	isMissing: (error: unknown) => boolean,
): { phase: ReadPhase; busy: boolean } {
	const real =
		r.status === "error"
			? r.isRefetchError
			: r.status === "success" && !r.isPlaceholderData;
	let phase: ReadPhase;
	if (real) phase = "ready";
	else if (r.status === "error")
		phase = isMissing(r.error) ? "missing" : "failed";
	else phase = r.isEnabled ? "waiting" : "idle";
	return {
		phase,
		busy:
			r.fetchStatus === "fetching" && phase !== "waiting" && phase !== "idle",
	};
}

export function endedReason(words: Words, phase?: string): string | undefined {
	return isEnded(phase) ? endedSentence(words, phase) : undefined;
}

/** Whether a selection's `phase` says its read ended: failed, or missing. */
export function isEnded<F extends string | undefined>(
	shape: F,
): shape is F & ("failed" | "missing") {
	return shape === "failed" || shape === "missing";
}

function endedSentence(words: Words, ended: "failed" | "missing") {
	return ended === "failed" ? words.readFailed : words.missing;
}

const SELECTION = Symbol.for("@slotform/ui-core/selection");

export interface Selection<T> {
	/** @internal */ readonly [SELECTION]: {
		readonly reads: readonly Query<unknown>[];
		readonly quiet: readonly boolean[];
		readonly pick: (data: readonly unknown[], real: readonly boolean[]) => T;
	};
	/** A value derived from this one, drawn as this one is drawn while it has none. */
	select<U>(fn: (value: T) => U): Selection<U>;
	/** Real data when its reads have it, `fallback` in every other state (waiting, idle, paused, failed, missing). */
	or<F>(fallback: F): Selection<T | F>;
}

export type QueryKind = "query" | "pages" | "window" | "stream" | "send";

/** The input of a paginated read less what pages it and orders it (`cursor`, `offset`, `limit`, `sort`): what a selection over the read names. */
export type FilterOf<I> = I extends object
	? Omit<I, "cursor" | "offset" | "limit" | "sort">
	: never;

interface Sorting<T, Q> {
	readonly columns: readonly string[];
	readonly by: (
		sort: { column: string; direction: "asc" | "desc" } | undefined,
	) => Query<T, Q>;
}

export interface Query<T, Q = unknown> extends Selection<T> {
	readonly key: string;
	readonly options: ReadOptions;
	readonly missing: (error: unknown) => boolean;
	readonly kind: QueryKind;
	/** A paginated read's query: its input less the paging and the sort. */
	readonly query?: Q;
	/** Present when the procedure declares `sort`: a Table over the read sends its header sort through the input. */
	readonly sorting?: Sorting<T, Q>;
	/** A window read's page at an offset, which `ensurePages` and `extend` load, abandoned once the signal aborts. */
	readonly page?: (offset: number, signal: AbortSignal) => Promise<WindowPage>;
}

export interface QueryHow<T = unknown, Q = unknown> {
	missing?: (error: unknown) => boolean;
	kind?: QueryKind;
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

type Lifted<T, K extends string> = T extends readonly (infer E)[]
	? readonly Lifted<E, K>[]
	: T extends (...args: never[]) => unknown
		? T
		: T extends object
			? {
					[P in keyof T]: P extends K ? T[P] | Selection<T[P]> : T[P];
				}
			: T;

/** A data prop whose text props may be selections too: a constant, a selection of the whole, or a constant with selections in its `K` props (an act's `blocked`, an option's `description`). */
export type Fielded<T, K extends string> = Datum<T> | Lifted<T, K>;

function walk(
	value: unknown,
	keys: readonly string[],
	take: (found: Selection<unknown>) => unknown,
): unknown {
	if (Array.isArray(value)) {
		let changed = false;
		const out = value.map((one) => {
			const next = walk(one, keys, take);
			if (next !== one) changed = true;
			return next;
		});
		return changed ? out : value;
	}
	if (!isPlain(value) || isSelection(value)) return value;
	let out: Record<string, unknown> | undefined;
	for (const key of Object.keys(value)) {
		const field = value[key];
		const next = keys.includes(key) && isSelection(field) ? take(field) : field;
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
): Datum<T>;
export function lift<T, K extends string>(
	value: Fielded<T, K> | undefined,
	keys: readonly K[],
): Datum<T> | undefined;
export function lift<T, K extends string>(
	value: Fielded<T, K> | undefined,
	keys: readonly K[],
): Datum<T> | undefined {
	if (typeof value !== "object" || value === null || isSelection(value)) {
		return value as Datum<T> | undefined;
	}
	const id = keys.join(",");
	const held = lifts.get(value)?.get(id);
	if (held !== undefined) return held as Datum<T>;
	const found: Selection<unknown>[] = [];
	walk(value, keys, (one) => {
		found.push(one);
		return one;
	});
	const made =
		found.length === 0
			? value
			: select(found, (...values) => {
					let at = 0;
					return walk(value, keys, () => values[at++]);
				});
	const cache = lifts.get(value) ?? new Map<string, unknown>();
	cache.set(id, made);
	lifts.set(value, cache);
	return made as Datum<T>;
}

type DrawnPhase = "waiting" | "still" | "failed" | "missing";
export type Drawn<T> =
	| { readonly painted: false; readonly value: T }
	| { readonly painted: true; readonly phase: DrawnPhase };

function isSelection(v: unknown): v is Selection<unknown> {
	return typeof v === "object" && v !== null && SELECTION in v;
}

const SELECTION_PROTOTYPE = {};

function selection<T>(
	reads: readonly Query<unknown>[],
	quiet: readonly boolean[],
	pick: (data: readonly unknown[], real: readonly boolean[]) => T,
): Selection<T> {
	return Object.assign(Object.create(SELECTION_PROTOTYPE) as Selection<T>, {
		[SELECTION]: { reads, quiet, pick },
		select: (fn) =>
			selection(reads, quiet, (data, real) => fn(pick(data, real))),
		or: (fallback) =>
			selection(
				reads,
				reads.map(() => true),
				(data, real) => (real.every(Boolean) ? pick(data, real) : fallback),
			),
	} satisfies Partial<Selection<T>>);
}

type Page = { data: unknown[]; nextCursor: string | null };
type Pages = { pages: readonly Page[] };

const isWindowState = (data: unknown): data is WindowState =>
	!Array.isArray((data as Pages).pages);

export function moreOf(data: unknown): boolean {
	if (data === undefined) return false;
	if (isWindowState(data)) return data.reach * data.size < data.total;
	const last = (data as Pages).pages.at(-1);
	return last !== undefined && last.nextCursor != null;
}

function flatten(data: unknown): unknown {
	if (data === undefined) return data;
	if (isWindowState(data)) {
		return Array.from({ length: data.reach }, (_, page) => [
			...(data.pages[page] ?? []),
		]).flat();
	}
	return (data as Pages).pages.flatMap((page) => page.data);
}

const pages = (kind: QueryKind) => kind === "pages" || kind === "window";

/** One selection over several: `fn` takes each one's value in order, once every one has it. */
export function select<const S extends readonly Selection<unknown>[], R>(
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
		(data, real) => {
			let from = 0;
			const values = parts.map((p) => {
				const to = from + p.reads.length;
				const value = p.pick(data.slice(from, to), real.slice(from, to));
				from = to;
				return value;
			});
			return fn(...(values as never));
		},
	);
}

/** How a component observes a read: it `draws` it (its failure stands in a frame that holds the read), it `holds` it (the frame its failure stands in), or neither (a hook that answers its own state); `silent` observes without redrawing. */
export interface Observed {
	read: Query<unknown>;
	role?: "draws" | "holds";
	silent?: boolean;
}

const isReal = (r: ReadAnswer) => !r.isPlaceholderData && r.data !== undefined;

function phaseOf(r: ReadAnswer, read: Query<unknown>): DrawnPhase {
	if (r.status === "error") return read.missing(r.error) ? "missing" : "failed";
	return !r.isEnabled || r.fetchStatus === "paused" ? "still" : "waiting";
}

export function planSelections(values: readonly unknown[]): {
	reads: readonly Query<unknown>[];
	painted: readonly Query<unknown>[];
	queries: (role: "draws" | "holds") => Observed[];
	draw: (results: readonly ReadAnswer[]) => readonly Drawn<unknown>[];
} {
	const reads: Query<unknown>[] = [];
	const slots = new Map<string, number>();
	const slotOf = (r: Query<unknown>) => {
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
		queries: (role) =>
			reads.map((read, slot) => (plain.has(slot) ? { read, role } : { read })),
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
					phaseOf(inputs[k] as ReadAnswer, p.reads[k] as Query<unknown>),
				);
				const ended = phases.find(isEnded);
				return {
					painted: true,
					phase: ended ?? (phases.includes("still") ? "still" : "waiting"),
				};
			}),
	};
}

export function pagesOf(v: unknown): Query<unknown> | undefined {
	if (!isSelection(v)) return undefined;
	const reads = v[SELECTION].reads;
	const only = reads.length === 1 ? reads[0] : undefined;
	return only && pages(only.kind) ? only : undefined;
}

export function readsOf(v: unknown): readonly Query<unknown>[] {
	return isSelection(v) ? v[SELECTION].reads : [];
}

export function readKey(v: unknown): string | undefined {
	return isSelection(v)
		? v[SELECTION].reads.map((r) => r.key).join("|")
		: undefined;
}

export const dev = () => process.env.NODE_ENV !== "production";

export function queryOf<T, Q = unknown>(
	options: ReadOptions,
	key: string,
	how: QueryHow<T, Q> & { missing: (error: unknown) => boolean },
): Query<T, Q> {
	const kind = how.kind ?? "query";
	const reads: Query<unknown>[] = [];
	const self: Query<T, Q> = Object.assign(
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
