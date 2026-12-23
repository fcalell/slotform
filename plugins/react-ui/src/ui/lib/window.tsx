import { dev } from "@slotform/ui-core/read";
import {
	OVERSCAN,
	ranged,
	VIRTUAL_FROM,
	windowEntries,
} from "@slotform/ui-core/window";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
	createContext,
	type Key,
	type ReactElement,
	type ReactNode,
	type RefObject,
	use,
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { spacing } from "./measure.ts";

/** The nearest element that scrolls vertically, which a long collection windows against; none draws every row. */
export const Scroller = createContext<{
	holder: RefObject<HTMLElement | null>;
	node: HTMLElement | null;
} | null>(null);

/** A scrolling body's `Scroller` value (its `holder` and `node`) and the ref that fills it (and `own`, the host's ref to the same element). */
export function useScroller<T extends HTMLElement = HTMLElement>(
	own?: RefObject<T | null>,
) {
	const holder = useRef<HTMLElement | null>(null);
	const [node, setNode] = useState<HTMLElement | null>(null);
	const ref = useCallback(
		(element: T | null) => {
			holder.current = element;
			if (own) own.current = element;
			setNode(element);
		},
		[own],
	);
	return useMemo(() => ({ holder, node, ref }), [node, ref]);
}

const estimate = () => spacing("row");
const SETTLED = 150;

interface WindowProps {
	count: number;
	keyOf: (index: number) => Key;
	row: (index: number) => ReactElement;
	box: RefObject<HTMLElement | null>;
	keep?: number;
	end?: boolean;
	opening?: { index: number; offset: number };
	spacer?: "div" | "tr";
	horizontal?: boolean;
	onRange?: (indices: readonly number[]) => void;
}

function into(
	scroller: HTMLElement,
	box: HTMLElement | null,
	horizontal: boolean,
): number {
	if (!box) return 0;
	const view = scroller.getBoundingClientRect();
	const at = box.getBoundingClientRect();
	return horizontal
		? view.left + scroller.clientLeft - at.left
		: view.top + scroller.clientTop - at.top;
}

function gapOf(box: HTMLElement, horizontal: boolean): number {
	const style = getComputedStyle(box);
	return Number.parseFloat(horizontal ? style.columnGap : style.rowGap) || 0;
}

function placeOf(
	at: { index: number; key: Key } | undefined,
	keyOf: (index: number) => Key,
	count: number,
): number | undefined {
	if (!at) return undefined;
	for (let away = 0; away < count; away++) {
		for (const index of [at.index - away, at.index + away])
			if (index >= 0 && index < count && keyOf(index) === at.key) {
				at.index = index;
				return index;
			}
	}
	return undefined;
}

/** The rows of a long collection, drawn only near the scroller's view: TanStack Virtual places and ranges them, the mounted rows stand in the host's box between spacers that hold the room of the rest. An `opening` row is held at its offset while rows around it settle, until a scroll lands where the window did not put it. */
export function Window({
	count,
	keyOf,
	row,
	box,
	keep,
	end,
	opening,
	spacer = "div",
	horizontal = false,
	onRange,
}: WindowProps): ReactNode {
	const scroll = use(Scroller);
	const scroller = scroll?.node ?? null;
	const on = scroll !== null && count >= VIRTUAL_FROM;
	const view = {
		width: scroller?.clientWidth ?? window.innerWidth,
		height: scroller?.clientHeight ?? window.innerHeight,
	};
	const focused = useRef<{ index: number; key: Key }>(undefined);
	const keys = useRef(keyOf);
	keys.current = keyOf;
	const [shape, setShape] = useState<{ gap: number; size: number }>();
	const { gap, size } = shape ?? { gap: 0, size: estimate() };
	const applied = useRef(0);
	const landed = useRef<number>(undefined);
	const sync = useRef<() => void>(undefined);
	const heard = useRef(false);
	const extentOf = (node: Element | undefined) => {
		const rect = node?.getBoundingClientRect();
		return (horizontal ? rect?.width : rect?.height) ?? 0;
	};
	const extract = useCallback(
		(range: Parameters<typeof ranged>[0]) =>
			ranged(range, [
				placeOf(focused.current, keys.current, range.count),
				keep,
			]),
		[keep],
	);
	const virtualizer = useVirtualizer<HTMLElement, Element>({
		count,
		horizontal,
		enabled: on,
		getScrollElement: () => scroll?.holder.current ?? null,
		estimateSize: () => size,
		getItemKey: keyOf,
		gap,
		overscan: OVERSCAN,
		rangeExtractor: extract,
		useFlushSync: false,
		initialRect: view,
		initialOffset: () =>
			end
				? Math.max(0, count * size - (horizontal ? view.width : view.height))
				: 0,
		observeElementOffset: (instance, report) => {
			const element = instance.scrollElement;
			if (!element) return;
			let running = false;
			let timer: ReturnType<typeof setTimeout> | undefined;
			heard.current = false;
			const send = () => {
				heard.current = true;
				applied.current = 0;
				report(into(element, box.current, horizontal), running);
			};
			const onScroll = () => {
				running = true;
				send();
				clearTimeout(timer);
				timer = setTimeout(() => {
					running = false;
					send();
				}, SETTLED);
			};
			element.addEventListener("scroll", onScroll, { passive: true });
			sync.current = () => {
				if (into(element, box.current, horizontal) !== instance.scrollOffset) {
					send();
				}
			};
			const resize = new ResizeObserver(send);
			resize.observe(element);
			for (const child of element.children) resize.observe(child);
			return () => {
				sync.current = undefined;
				element.removeEventListener("scroll", onScroll);
				clearTimeout(timer);
				resize.disconnect();
			};
		},
		scrollToFn: (offset, { adjustments, behavior }, instance) => {
			const element = instance.scrollElement;
			if (!element) return;
			if (!heard.current && adjustments === undefined && !end) {
				sync.current?.();
				return;
			}
			const now = horizontal ? element.scrollLeft : element.scrollTop;
			const to =
				adjustments === undefined
					? now - into(element, box.current, horizontal) + offset
					: now + adjustments - applied.current;
			applied.current = adjustments ?? 0;
			element.scrollTo(
				horizontal ? { left: to, behavior } : { top: to, behavior },
			);
			landed.current = horizontal ? element.scrollLeft : element.scrollTop;
		},
	});
	const placed = on
		? virtualizer.getVirtualItems().map(({ index, start, end: stop }) => ({
				index,
				start,
				end: stop,
			}))
		: [];
	const entries = on
		? windowEntries(placed, count, virtualizer.getTotalSize(), gap)
		: [];
	const drawn = useRef(entries);
	useLayoutEffect(() => {
		drawn.current = entries;
	});

	const range = on
		? entries.flatMap((entry) => ("row" in entry ? [entry.row] : [])).join()
		: undefined;
	useLayoutEffect(() => {
		if (range === undefined)
			onRange?.(Array.from({ length: count }, (_, i) => i));
		else onRange?.(range === "" ? [] : range.split(",").map(Number));
	}, [range, count, onRange]);

	useLayoutEffect(() => sync.current?.());

	useLayoutEffect(() => {
		if (shape) virtualizer.measure();
	}, [shape, virtualizer]);

	const [opens] = useState(opening);
	const anchor = useRef(opens);
	const hold = useRef<() => void>(undefined);
	useLayoutEffect(() => {
		hold.current = () => {
			const target = anchor.current;
			const element = scroll?.holder.current;
			if (!target || !element || (on && !shape)) return;
			const side = horizontal ? "left" : "top";
			const slot = on
				? drawn.current.findIndex(
						(entry) => "row" in entry && entry.row === target.index,
					)
				: target.index;
			const node = slot < 0 ? undefined : box.current?.children[slot];
			let moved: number;
			if (node) {
				moved =
					node.getBoundingClientRect()[side] -
					element.getBoundingClientRect()[side] +
					target.offset;
			} else {
				const at = on && virtualizer.getOffsetForIndex(target.index, "start");
				if (!at) return;
				moved = at[0] - into(element, box.current, horizontal) + target.offset;
			}
			if (Math.abs(moved) >= 0.5) {
				element.scrollBy({ [side]: moved, behavior: "instant" });
			}
			landed.current = horizontal ? element.scrollLeft : element.scrollTop;
		};
		hold.current();
	});
	useEffect(() => {
		const element = scroller;
		const content = box.current;
		if (!element || !content || !anchor.current) return;
		const release = () => {
			const now = horizontal ? element.scrollLeft : element.scrollTop;
			if (Math.abs(now - (landed.current ?? now)) > 1) {
				anchor.current = undefined;
				rows.disconnect();
				element.removeEventListener("scroll", release);
			}
		};
		const rows = new ResizeObserver(() => hold.current?.());
		rows.observe(content);
		for (const child of content.children) rows.observe(child);
		element.addEventListener("scroll", release, { passive: true });
		return () => {
			rows.disconnect();
			element.removeEventListener("scroll", release);
		};
	});

	const watch = useRef<ResizeObserver | null>(null);
	const indexed = useRef(new Map<Element, number>());
	useEffect(() => {
		const element = box.current;
		if (!on || !element) {
			setShape(undefined);
			return;
		}
		const found = drawn.current;
		const mounted = [...element.children].slice(0, found.length);
		if (dev()) check(found, mounted);
		const first = found.findIndex((entry) => "row" in entry);
		if (!shape && first >= 0) {
			setShape({
				gap: gapOf(element, horizontal),
				size: extentOf(mounted[first]) || estimate(),
			});
			return;
		}
		const rowsAt = new Map<Element, number>();
		found.forEach((entry, at) => {
			const node = mounted[at];
			if (!node || !("row" in entry)) return;
			rowsAt.set(node, entry.row);
			virtualizer.resizeItem(entry.row, extentOf(node));
		});
		indexed.current = rowsAt;
		watch.current ??= new ResizeObserver((entries) => {
			for (const entry of entries) {
				const index = indexed.current.get(entry.target);
				if (index !== undefined && entry.target.isConnected) {
					virtualizer.resizeItem(index, extentOf(entry.target));
				}
			}
			hold.current?.();
		});
		watch.current.disconnect();
		for (const node of rowsAt.keys()) watch.current.observe(node);
	});
	useEffect(() => () => watch.current?.disconnect(), []);

	useEffect(() => {
		const element = box.current;
		if (!on || !element) return;
		const focus = (event: FocusEvent) => {
			const target = event.target instanceof Node ? event.target : null;
			const at = [...element.children].findIndex((node) =>
				node.contains(target),
			);
			const entry = drawn.current[at];
			focused.current =
				entry && "row" in entry
					? { index: entry.row, key: keys.current(entry.row) }
					: undefined;
		};
		const blur = (event: FocusEvent) => {
			const to =
				event.relatedTarget instanceof Node ? event.relatedTarget : null;
			if (!element.contains(to)) {
				focused.current = undefined;
			}
		};
		element.addEventListener("focusin", focus);
		element.addEventListener("focusout", blur);
		element.style.overflowAnchor = "none";
		return () => {
			element.removeEventListener("focusin", focus);
			element.removeEventListener("focusout", blur);
			element.style.overflowAnchor = "";
		};
	}, [on, box]);

	if (!on) return Array.from({ length: count }, (_, index) => row(index));
	const Space = spacer;
	return entries.map((entry) => {
		if ("row" in entry) return row(entry.row);
		const style = horizontal ? { width: entry.space } : { height: entry.space };
		return Space === "tr" ? (
			<tr key={`window-${entry.before}`} aria-hidden data-spacer>
				<td style={{ ...style, padding: 0, border: 0 }} />
			</tr>
		) : (
			<div
				key={`window-${entry.before}`}
				aria-hidden
				data-spacer
				style={style}
				className="shrink-0"
			/>
		);
	});
}

function check(
	entries: ReturnType<typeof windowEntries>,
	mounted: readonly Element[],
): void {
	entries.forEach((entry, at) => {
		const space = mounted[at]?.getAttribute("aria-hidden") === "true";
		if (mounted[at] === undefined || space !== !("row" in entry)) {
			throw new Error(
				"Window: each row must be exactly one element, the first children of the box",
			);
		}
	});
}
