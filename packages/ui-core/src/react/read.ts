import {
	keepPreviousData,
	skipToken,
	type UseQueryOptions,
	useInfiniteQuery,
	useQueries,
	useQuery,
} from "@tanstack/react-query";
import {
	createContext,
	createElement,
	type ReactNode,
	use,
	useCallback,
	useEffect,
	useId,
	useMemo,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";
import { reached } from "../reached.ts";
import {
	combine,
	createFlags,
	type Datum,
	type Drawn,
	endedReason,
	type Fielded,
	frameOf,
	type Held,
	type Holds,
	heldStandIn,
	holdReads,
	holdsOf,
	isEnded,
	isPagesOptions,
	isSelection,
	lift,
	type More,
	moreOf,
	NO_HOLDS,
	type Observed,
	placeholderData,
	planFrame,
	planSelections,
	type Read,
	type ReadAnswer,
	type ReadOptions,
	type Selection,
	type WindowState,
	type WindowView,
} from "../read.ts";
import { OPTION_TEXT, type OptionText } from "../reason.ts";
import type { Words } from "../tokens.ts";
import { reachesEnd } from "../window.ts";
import { usePort } from "./port.ts";

type Unwrap<D> = D extends Selection<infer T> ? T : D;

const optionsOf = (o: Observed): ReadOptions => ({
	...o.read.options,
	...(o.standIn && { placeholderData: o.standIn }),
	...(o.silent && { notifyOnChangeProps: [] }),
});

export function useSelections<const V extends readonly unknown[]>(
	values: V,
): {
	readonly [K in keyof V]: Drawn<Unwrap<V[K]>>;
} {
	const plan = useMemo(() => planSelections(values), [values]);
	return useQueries({
		queries: plan.queries(placeholderData).map(optionsOf),
		combine: plan.draw,
	}) as never;
}

export function useDrawsFailure(values: readonly unknown[]): void {
	const plan = useMemo(() => planSelections(values), [values]);
	useQueries({
		queries: plan.painted.map((read) =>
			optionsOf({ read, standIn: heldStandIn, silent: true }),
		),
	});
}

export function usePainted(values: readonly unknown[]): boolean {
	const plan = useMemo(() => planSelections(values), [values]);
	const combine = useMemo(
		() => (results: readonly ReadAnswer[]) =>
			plan.draw(results).some((drawn) => drawn.painted),
		[plan],
	);
	return useQueries({
		queries: plan.queries(placeholderData).map(optionsOf),
		combine,
	});
}

const HoldsContext = createContext<Holds>(NO_HOLDS);

export function FrameHolds(props: { holds: Holds; children?: ReactNode }) {
	return createElement(HoldsContext, { value: props.holds }, props.children);
}

const FLAGS = createFlags();

export function useFrameRead<S>(
	selection: Selection<unknown> | undefined,
	derive: (held: Held) => S,
): {
	state: S;
	retry: () => Promise<unknown>;
	holding: boolean;
	flags: boolean;
	holds: Holds;
} {
	const port = usePort();
	const enclosing = use(HoldsContext);
	const plan = useMemo(
		() =>
			planFrame(
				selection,
				derive,
				(r) => ({ fetchMore: port.fetchingNext(r) }),
				enclosing,
			),
		[selection, derive, port, enclosing],
	);
	const holds = holdsOf(enclosing, plan.held);
	const id = useId();
	const hash = plan.held?.key;
	useEffect(
		() => (hash === undefined ? undefined : FLAGS.take(hash, id)),
		[hash, id],
	);
	const flagged = () => hash !== undefined && FLAGS.flags(hash, id);
	const flags = useSyncExternalStore(FLAGS.subscribe, flagged, flagged);
	useEffect(
		() => holdReads(plan.held ? [plan.held, ...plan.extra] : []),
		[plan],
	);
	const state = useQueries({
		queries: plan.queries.map(optionsOf),
		combine: plan.combine,
	});
	const retry = () => (plan.held ? port.retry(plan.held) : Promise.resolve());
	return { state, retry, holding: plan.held !== undefined, flags, holds };
}

/** A frame's one subscription to its read (a read or a selection): the shape it draws (from its own selection's reads), its count, whether it refetches, whether it holds its read (it draws that read's busy, stale and paused flags), whether it `flags` it (of sibling frames over one read, the first draws the busy mark), the hashes it and its ancestors hold (`held`, for its body to publish) and the retry. */
export function useFrame(read?: Selection<unknown>) {
	const {
		state,
		retry,
		holding,
		flags,
		holds: held,
	} = useFrameRead(read, frameOf);
	return {
		...state,
		holds: holding,
		flags,
		held,
		retry,
	};
}

export type Frame = ReturnType<typeof useFrame>;

/** A collection's subscription to its items: what it draws (the stand-in while its read waits) and its own frame, from its own selection alone, so its failed, missing and empty shapes never depend on what stands above it. */
export function useCollection<T>(items: Datum<readonly T[]>) {
	const [drawn] = useSelections([items] as const);
	const frame = useFrame(isSelection(items) ? items : undefined);
	return { drawn: drawn as Drawn<readonly T[]>, frame };
}

/** A row's subscription to the selections it draws (a definition's value and description, a meter's label, value and max): the row is their frame, as a collection is its items'. */
export function useRow(data: readonly unknown[]) {
	const selection = useMemo(() => {
		const drawn = data.filter(isSelection);
		return drawn.length > 0 ? combine(drawn, () => null) : undefined;
	}, [data]);
	const frame = useFrame(selection);
	const ended = frame.holds && isEnded(frame.shape) ? frame.shape : undefined;
	return { ended, busy: frame.busy, retry: frame.retry };
}

const NO_FLAGS = () => null;

/** A control's subscription to its options: what it draws (the stand-in while its read waits, with the phase it stands in) and the retry. */
export function useOptions<O>(given: Fielded<O, OptionText>) {
	const options = lift<O, OptionText>(given, OPTION_TEXT, "options");
	const [drawn] = useSelections([options] as const);
	const { retry } = useFrameRead(
		isSelection(options) ? options : undefined,
		NO_FLAGS,
	);
	return { drawn: drawn as Drawn<O>, retry };
}

/** What the bar that submits a frame's data takes from the frame's own read: whether its filled act paints (the read waits or stands still, so the bar keeps its loaded box) and the reason it stands blocked under (the read failed or is missing). */
export function submitOf(words: Words, shape: Frame["shape"]) {
	return {
		waiting: shape === "waiting" || shape === "still",
		ended: endedReason(words, shape),
	};
}

/** Whether a frame has a body to draw: its failed, missing or empty shape, or children that draw. A frame with neither draws no body box, since an empty one only takes its padding. */
export function hasBody(frame: Frame, children: ReactNode): boolean {
	return (
		isEnded(frame.shape) ||
		frame.shape === "empty" ||
		(children !== undefined && children !== null && children !== false)
	);
}

function rowsOf(state: WindowState): unknown[] {
	const rows = new Array<unknown>(state.total);
	for (const [page, loaded] of Object.entries(state.pages) as [
		string,
		readonly unknown[],
	][]) {
		const from = Number(page) * state.size;
		loaded.forEach((row, at) => {
			if (from + at < state.total) rows[from + at] = row;
		});
	}
	return rows;
}

const IDLE: UseQueryOptions = {
	queryKey: ["slotform", "window", "idle"],
	queryFn: skipToken,
};

function useWindowState(read: Read<unknown> | undefined): {
	state: WindowState | undefined;
	kept: boolean;
} {
	const options = read?.options ?? IDLE;
	if (isPagesOptions(options)) {
		throw new Error(
			`The read ${read?.key} is a pages read, so it has no window.`,
		);
	}
	const query = useQuery({
		...options,
		enabled: false,
		placeholderData: keepPreviousData,
	});
	const state: WindowState | undefined = query.data;
	return { state, kept: query.isPlaceholderData };
}

/** A pages read's next page, observed without fetching by mounting. */
export function useNextPage(read: Read<unknown>): More {
	const { options } = read;
	if (!isPagesOptions(options)) {
		throw new Error(
			`The read ${read.key} is not a pages read, so it has no next page.`,
		);
	}
	const query = useInfiniteQuery({ ...options, enabled: false });
	return {
		next: query.hasNextPage,
		fetching: query.isFetchingNextPage,
		failed: query.isFetchNextPageError,
		fetch: () => query.fetchNextPage(),
	};
}

/** A collection's side of a window read: the same query the frame holds and the leaf draws, observed with the previous query's data kept until the new one has a first page (a changed input is a new key; the old rows stay drawn). */
export function useWindow(
	read: Read<unknown> | undefined,
): WindowView | undefined {
	const port = usePort();
	const { state, kept } = useWindowState(read);
	const latest = useRef(read);
	latest.current = read;
	const ensure = useCallback(
		(pages: readonly number[]) =>
			latest.current
				? port.ensurePages(latest.current, pages)
				: Promise.resolve(),
		[port],
	);
	return useMemo(
		() =>
			state
				? {
						total: state.total,
						size: state.size,
						rows: rowsOf(state),
						kept,
						ensure,
					}
				: undefined,
		[state, kept, ensure],
	);
}

/** The collection's side of a window read below the scroller (or one whose rows are only listed): "Show more" loads the page after the rows loaded from the start. */
export function useWindowMore(read: Read<unknown>): More {
	const port = usePort();
	const { state } = useWindowState(read);
	const [pending, setPending] = useState(false);
	const [failed, setFailed] = useState(false);
	const fetch = async () => {
		if (!state) return;
		setPending(true);
		setFailed(false);
		try {
			await port.ensurePages(read, [reached(state)]);
		} catch {
			setFailed(true);
		} finally {
			setPending(false);
		}
	};
	return { next: moreOf(state), fetching: pending, failed, fetch };
}

/** Whether a windowed collection's mounted rows reach the last of its `count` loaded (`reachesEnd`), for its more row to fetch without a press. */
export function useReach(count: number): {
	reached: boolean;
	onLast: (last: number) => void;
} {
	const [seen, setSeen] = useState<number>();
	const onLast = useCallback(
		(last: number) => setSeen(reachesEnd(last, count) ? count : undefined),
		[count],
	);
	return { reached: seen === count, onLast };
}
