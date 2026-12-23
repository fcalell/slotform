import type { Dragged, Drop, Moved } from "@slotform/ui-core/descriptors";
import {
	accepts,
	type Band,
	bandAt,
	DRAG_DELAY,
	DROP_HOLD,
	edgeDepth,
	edgeSpeed,
	moveOf,
	pressed,
	sideOf,
} from "@slotform/ui-core/drag";
import { createStore } from "@slotform/ui-core/store";
import { counted, type Words } from "@slotform/ui-core/tokens";
import {
	type PointerEvent as ReactPointerEvent,
	useEffect,
	useId,
	useMemo,
	useRef,
	useSyncExternalStore,
} from "react";
import { type MenuEntry, useOneAct } from "./act.ts";

interface Source {
	drag?: Dragged;
	label: string;
	reorder?: Reordering;
}

interface Reordering {
	id: string;
	root: () => HTMLElement | null;
	ids: () => readonly (string | undefined)[];
	move: (id: string, to: Moved) => void;
}

interface Line {
	left: number;
	top: number;
	width: number;
}

interface View {
	label: string;
	x: number;
	y: number;
	over: string | undefined;
	line: Line | undefined;
}

interface Live {
	source: Source;
	holding: string | undefined;
	since: number;
	x: number;
	y: number;
	over: string | undefined;
	moved: Moved | undefined;
	line: Line | undefined;
}

interface Target {
	id: string;
	drop: () => Drop | undefined;
	run: (drag: Dragged) => void;
	path: string;
	route: string | undefined;
}

interface Listing {
	drop: () => Drop | undefined;
	path: string;
	route: string | undefined;
}

interface Hold {
	wants: (kind: string) => boolean;
	open: () => void;
}

const targets = new Map<string, Target>();
const listed = new Map<string, Listing>();
const holds = new Map<string, Hold>();
const store = createStore<View | undefined>(undefined);
let version = 0;

function same(a: View | undefined, b: View | undefined): boolean {
	if (!a || !b) return a === b;
	return (
		a.x === b.x &&
		a.y === b.y &&
		a.over === b.over &&
		a.label === b.label &&
		a.line?.top === b.line?.top &&
		a.line?.left === b.line?.left &&
		a.line?.width === b.line?.width
	);
}

/** The drag in progress, for the layer that draws its label and its line. */
export function useDrag(): View | undefined {
	return useSyncExternalStore(store.subscribe, store.get, () => undefined);
}

let holders = 0;

/** Holds the page still under a finger's drag while `on`, a part `press` drags being mounted: the first holder registers the one non-passive `touchmove` listener, the last to unmount removes it. */
export function useTouchHold(on: boolean): void {
	useEffect(() => {
		if (!on) return undefined;
		if (holders++ === 0)
			window.addEventListener("touchmove", holdPage, { passive: false });
		return () => {
			if (--holders === 0) window.removeEventListener("touchmove", holdPage);
		};
	}, [on]);
}

function holdPage(event: TouchEvent) {
	if (standing === "drag" && event.cancelable) event.preventDefault();
}

function canScroll(element: Element, side: number): boolean {
	if (!/auto|scroll/.test(getComputedStyle(element).overflowY)) return false;
	return side < 0
		? element.scrollTop > 0
		: Math.ceil(element.scrollTop) + element.clientHeight <
				element.scrollHeight;
}

function hold(live: Live, found: Element[]) {
	const kind = live.source.drag?.kind;
	let holding: string | undefined;
	if (kind !== undefined) {
		for (const element of found) {
			const id = element.closest<HTMLElement>("[data-hold]")?.dataset.hold;
			if (id !== undefined && holds.get(id)?.wants(kind)) {
				holding = id;
				break;
			}
		}
	}
	const now = performance.now();
	if (holding !== live.holding) {
		live.holding = holding;
		live.since = now;
	} else if (holding !== undefined && now - live.since >= DROP_HOLD) {
		holds.get(holding)?.open();
		live.since = now;
	}
}

function swallowClick() {
	const stop = (event: Event) => {
		event.stopPropagation();
		event.preventDefault();
	};
	window.addEventListener("click", stop, { capture: true, once: true });
	setTimeout(() => window.removeEventListener("click", stop, true), 0);
}

const OWN =
	"button:not([data-hit]), input, textarea, select, [contenteditable], [role=menuitem], [role=checkbox], [role=slider], [data-nodrag]";

let standing: "press" | "drag" | undefined;

/** Starts a press on a row. */
export function press(
	event: ReactPointerEvent<Element>,
	make: () => Source | undefined,
): void {
	if (standing) return;
	if (event.button !== 0 || !event.isPrimary) return;
	if (event.target instanceof Element && event.target.closest(OWN)) return;
	const pointer = event.pointerType;
	const { pointerId } = event;
	const mine = (next: PointerEvent) => next.pointerId === pointerId;
	const start = { x: event.clientX, y: event.clientY };
	const at = { ...start };
	let held = pointer !== "touch";
	let live: Live | undefined;
	let frame = 0;
	let band: Band | undefined;
	let timer: ReturnType<typeof setTimeout> | undefined;

	const stop = (event: Event) => event.preventDefault();

	const probe = (found: Element[]) => {
		if (!live) return;
		const { source } = live;
		let over: string | undefined;
		for (const element of found) {
			const mark = element.closest<HTMLElement>("[data-drop]");
			const target = mark && targets.get(mark.dataset.drop ?? "");
			const drop = target?.drop();
			if (
				target &&
				drop &&
				drop.blocked === undefined &&
				accepts(drop.accepts, source.drag?.kind)
			) {
				over = target.id;
				break;
			}
		}
		let moved: Moved | undefined;
		let line: Line | undefined;
		const order = source.reorder;
		const root = order?.root();
		if (order && root && over === undefined) {
			for (const element of found) {
				const mark = element.closest<HTMLElement>("[data-row]");
				if (!mark || !root.contains(mark)) continue;
				const row = mark.closest("tr") ?? mark;
				const box = row.getBoundingClientRect();
				const side = sideOf(live.y, box.top, box.height);
				moved = moveOf(order.ids(), order.id, mark.dataset.row ?? "", side);
				if (moved) {
					line = {
						left: box.left,
						width: box.width,
						top: side === "before" ? box.top : box.bottom,
					};
				}
				break;
			}
		}
		live.over = over;
		live.moved = moved;
		live.line = line;
	};

	const carry = (y: number, found: Element[], time: number) => {
		for (const scroller of found) {
			const box = scroller.getBoundingClientRect();
			const depth = edgeDepth(y, box.top, box.bottom);
			const side = Math.sign(depth);
			if (side === 0 || !canScroll(scroller, side)) continue;
			const step = bandAt(band, scroller, side, time);
			band = step.band;
			scroller.scrollTop += edgeSpeed(depth, step.elapsed, step.since);
			return;
		}
		band = undefined;
	};

	const tick = (time: number) => {
		frame = requestAnimationFrame(tick);
		if (!live) return;
		const found = document.elementsFromPoint(live.x, live.y);
		carry(live.y, found, time);
		hold(live, found);
		probe(found);
		const next: View = {
			label: live.source.label,
			x: live.x,
			y: live.y,
			over: live.over,
			line: live.line,
		};
		if (!same(store.get(), next)) store.set(next);
	};

	const begin = () => {
		const source = make();
		if (!source) return cleanup(false);
		live = {
			source,
			holding: undefined,
			since: 0,
			x: at.x,
			y: at.y,
			over: undefined,
			moved: undefined,
			line: undefined,
		};
		standing = "drag";
		window.getSelection()?.removeAllRanges();
		window.addEventListener("selectstart", stop);
		frame = requestAnimationFrame(tick);
	};

	const move = (next: PointerEvent) => {
		if (!mine(next)) return;
		at.x = next.clientX;
		at.y = next.clientY;
		if (live) {
			live.x = at.x;
			live.y = at.y;
			return;
		}
		const verdict = pressed(
			pointer,
			Math.hypot(at.x - start.x, at.y - start.y),
			held,
		);
		if (verdict === "cancel") cleanup(false);
		else if (verdict === "drag") begin();
	};

	const up = (next: PointerEvent) => {
		if (mine(next)) cleanup(true);
	};
	const cancel = (next: PointerEvent) => {
		if (mine(next)) cleanup(false);
	};
	const key = (event: KeyboardEvent) => {
		if (event.key !== "Escape") return;
		event.preventDefault();
		cleanup(false);
	};

	function cleanup(commit: boolean) {
		clearTimeout(timer);
		cancelAnimationFrame(frame);
		window.removeEventListener("pointermove", move);
		window.removeEventListener("pointerup", up);
		window.removeEventListener("pointercancel", cancel);
		window.removeEventListener("keydown", key, true);
		window.removeEventListener("contextmenu", stop);
		window.removeEventListener("selectstart", stop);
		standing = undefined;
		const done = live;
		live = undefined;
		if (!done) return;
		store.set(undefined);
		swallowClick();
		if (!commit) return;
		const { over, moved, source } = done;
		if (over !== undefined && source.drag) targets.get(over)?.run(source.drag);
		else if (moved && source.reorder) {
			source.reorder.move(source.reorder.id, moved);
		}
	}

	standing = "press";
	window.addEventListener("pointermove", move);
	window.addEventListener("pointerup", up);
	window.addEventListener("pointercancel", cancel);
	window.addEventListener("keydown", key, true);
	window.addEventListener("contextmenu", stop);
	if (pointer === "touch") {
		timer = setTimeout(() => {
			held = true;
			begin();
		}, DRAG_DELAY);
	}
}

/** What the label that follows the pointer reads: the row's name, or how many rows the pick holds (the counted `dragged` word). */
export function draggedLabel(
	words: Words,
	name: string,
	count: number,
): string {
	return count <= 1 ? name : counted(words.dragged, count);
}

function keyOf(drop: Drop | undefined): string {
	if (!drop) return "";
	const kinds =
		typeof drop.accepts === "string" ? drop.accepts : drop.accepts.join(",");
	return `${drop.label}|${drop.blocked ?? ""}|${kinds}`;
}

/** A place that takes a drag (`drop`, data): its `data-drop` mark, which the drag finds it by, and whether a drag it accepts is over it now. */
export function useDrop(
	drop: Drop | undefined,
	route?: string,
	path = "",
): {
	mark: { "data-drop": string } | Record<string, never>;
	over: boolean;
} {
	const id = useId();
	const acting = useOneAct(
		"toast",
		drop &&
			((dragged) => ({
				label: drop.label,
				onAct: () => drop.onDrop(dragged as Dragged),
				confirm: drop.confirm,
				done: drop.done,
				to: drop.to,
				subject: dragged,
				blocked: drop.blocked,
			})),
	);
	const latest = useRef({ drop, acting });
	latest.current = { drop, acting };
	const has = drop !== undefined;
	useEffect(() => {
		if (!has) return undefined;
		targets.set(id, {
			id,
			path,
			route,
			drop: () => latest.current.drop,
			run: (dragged) => {
				latest.current.acting.press(true, dragged);
			},
		});
		version++;
		store.emit();
		return () => {
			targets.delete(id);
			version++;
			store.emit();
		};
	}, [id, has, path, route]);
	const shows = keyOf(drop);
	const first = useRef(true);
	useEffect(() => {
		if (first.current) {
			first.current = false;
			return;
		}
		version++;
		store.emit();
	}, [shows]);
	const over = useSyncExternalStore(
		store.subscribe,
		() => store.get()?.over === id,
		() => false,
	);
	return { mark: has ? { "data-drop": id } : {}, over };
}

/** The drops of a set of places, offered by menu whether or not the place stands (a folded branch's children, a place a window has not drawn): the owner of the places' specs lists them, each with its `path`. */
export function useListedDrops(
	items: readonly { drop: Drop; path: string; route: string }[],
): void {
	const id = useId();
	const latest = useRef(items);
	latest.current = items;
	const shows = items
		.map((each) => `${each.path}|${keyOf(each.drop)}`)
		.join("\n");
	useEffect(() => {
		const keys = latest.current.map((each, at) => {
			const key = `${id}:${at}`;
			listed.set(key, {
				path: each.path,
				route: each.route,
				drop: () => latest.current[at]?.drop,
			});
			return key;
		});
		version++;
		store.emit();
		return () => {
			for (const key of keys) listed.delete(key);
			version++;
			store.emit();
		};
	}, [id, shows]);
}

/** A folded branch a drag opens by a hold: the `data-hold` mark the drag finds it by. While a drag of a kind `wants` accepts stands over the branch for a moment, `open` runs. Given none, the branch is no hold. */
export function useHold(hold: Hold | undefined): {
	"data-hold"?: string;
} {
	const id = useId();
	const latest = useRef(hold);
	latest.current = hold;
	const has = hold !== undefined;
	useEffect(() => {
		if (!has) return undefined;
		holds.set(id, {
			wants: (kind) => latest.current?.wants(kind) === true,
			open: () => latest.current?.open(),
		});
		return () => {
			holds.delete(id);
		};
	}, [id, has]);
	return has ? { "data-hold": id } : {};
}

/** The acts that do by menu what a drag of `kind` does by pointer: one for each drop standing that accepts it, running the drop with what `payload` reads when the act is pressed. */
export function useDropActs(
	kind: string | undefined,
	payload: () => Dragged,
): readonly MenuEntry[] {
	const stood = useSyncExternalStore(
		store.subscribe,
		() => version,
		() => 0,
	);
	const read = useRef(payload);
	read.current = payload;
	return useMemo(() => {
		if (kind === undefined) return [];
		const entries: { drop: Drop; path: string; route: string | undefined }[] =
			[];
		for (const each of [...targets.values(), ...listed.values()]) {
			const drop = each.drop();
			if (drop && accepts(drop.accepts, kind)) {
				entries.push({ drop, path: each.path, route: each.route });
			}
		}
		const places = entries.filter((each) => each.path);
		const stands = (label: string) =>
			places.filter((each) => each.drop.label === label);
		const acts: MenuEntry[] = [];
		const seen = new Set<string>();
		for (const each of entries) {
			const { drop, path, route } = each;
			const same = path
				? places.find(
						(one) => one.path === path && one.drop.label === drop.label,
					) !== each
				: route !== undefined &&
					places.some(
						(one) => one.route === route && one.drop.label === drop.label,
					);
			const key = `${drop.label}\0${path || route || ""}`;
			if (same || ((path || route) && seen.has(key))) continue;
			seen.add(key);
			const clash =
				path && new Set(stands(drop.label).map((one) => one.path)).size > 1;
			acts.push({
				key: `drop:${key}`,
				label: clash ? `${drop.label} (${path})` : drop.label,
				blocked: drop.blocked,
				confirm: drop.confirm,
				done: drop.done,
				to: drop.to,
				onAct: () => drop.onDrop(read.current()),
			});
		}
		return acts;
	}, [kind, stood]);
}
