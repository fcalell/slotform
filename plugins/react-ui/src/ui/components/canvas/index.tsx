import {
	type FocusEvent,
	type KeyboardEvent,
	type PointerEvent,
	type ReactNode,
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { IconButton } from "../button/index.tsx";
import { Press } from "../button/press.tsx";
import { Icon } from "../icon/index.tsx";

/** A place on the board, in its own pixels. */
export interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
}

interface View {
	x: number;
	y: number;
	zoom: number;
}

interface Point {
	x: number;
	y: number;
}

const EDGE = 28;
const DOTS = 24;
const TOOLS = 72;
const LEAST = 0.1;
const MOST = 1.25;
const STEP = 1.3;
const PAN = 60;
const LINE = 16;

const KEYS: Record<string, Point> = {
	ArrowLeft: { x: PAN, y: 0 },
	ArrowRight: { x: -PAN, y: 0 },
	ArrowUp: { x: 0, y: PAN },
	ArrowDown: { x: 0, y: -PAN },
};

const WRITES = "input, textarea, select, [contenteditable]";

const within = (value: number, least: number, most: number) =>
	Math.min(most, Math.max(least, value));

const between = (a: Point, b: Point) => ({
	x: (a.x + b.x) / 2,
	y: (a.y + b.y) / 2,
	apart: Math.hypot(a.x - b.x, a.y - b.y),
});

const pixelsOf = (event: WheelEvent, page: number) =>
	event.deltaMode === WheelEvent.DOM_DELTA_LINE
		? LINE
		: event.deltaMode === WheelEvent.DOM_DELTA_PAGE
			? page
			: 1;

export interface CanvasProps {
	label: string;
	/** How large the drawing is. */
	board: { width: number; height: number };
	/** The least zoom when it opens. */
	start: number;
	/** The most zoom when it opens or shows all. */
	most?: number;
	/** How much of its top is covered by something else, in pixels. */
	clear?: number;
	/** What is in view when it opens. Give the same object while it stays the same. */
	first?: Box;
	/** What is moved into view, such as the thing that is open. Give the same object while it stays the same. */
	focus?: Box;
	/** Controls that stand beside the zoom. */
	tools?: ReactNode;
	/** The drawing, at the size of the board. It hears the zoom, for what keeps its size, and which part of the board is seen from left to right, for what stays in view. */
	children: (zoom: number, seen: { from: number; to: number }) => ReactNode;
}

/** A large drawing that the person moves and zooms with a pointer, two fingers, a wheel or the keys. */
export function Canvas({
	label,
	board,
	start,
	most = 0.6,
	clear = 0,
	first,
	focus,
	tools,
	children,
}: CanvasProps) {
	const room = useRef<HTMLElement>(null);
	const drawing = useRef<HTMLDivElement>(null);
	const [view, setView] = useState<View>();
	const moved = useRef(false);
	const wide = useRef(0);
	const dragging = useRef(false);
	const fingers = useRef(new Map<number, Point>());
	const { width, height } = board;

	const fitted = useCallback(
		(least: number): View | undefined => {
			const box = room.current;
			if (!box || box.clientWidth === 0) return;
			const zoom = within(
				Math.min(
					(box.clientWidth - 2 * EDGE) / width,
					(box.clientHeight - 2 * EDGE) / height,
				),
				least,
				most,
			);
			return {
				zoom,
				x: Math.max(EDGE, (box.clientWidth - width * zoom) / 2),
				y: Math.max(EDGE + clear, (box.clientHeight - height * zoom) / 2),
			};
		},
		[width, height, most, clear],
	);

	const revealed = useCallback(
		(now: View, place?: Box): View => {
			const box = room.current;
			if (!box || !place) return now;
			const shift = (at: number, size: number, space: number, end: number) => {
				const from = at + (size * now.zoom > space ? 0 : EDGE * 2);
				if (from < EDGE * 3) return EDGE * 3 - from;
				const over = at + size * now.zoom + end - space;
				return over > 0 ? -over : 0;
			};
			return {
				...now,
				x:
					now.x +
					shift(now.x + place.x * now.zoom, place.width, box.clientWidth, EDGE),
				y:
					now.y +
					shift(
						now.y - clear + place.y * now.zoom,
						place.height,
						box.clientHeight - clear,
						TOOLS,
					),
			};
		},
		[clear],
	);

	useLayoutEffect(() => {
		const box = room.current;
		if (!box) return;
		const settle = () => {
			if (box.clientWidth === 0) return;
			const resized = wide.current !== box.clientWidth;
			wide.current = box.clientWidth;
			setView((now) => {
				if (now && (moved.current || (!resized && (focus || first))))
					return revealed(now, focus);
				const next = fitted(start);
				if (!next) return;
				const from = focus ?? first;
				return revealed(
					from && width * next.zoom > box.clientWidth - 2 * EDGE
						? {
								...next,
								x: box.clientWidth / 2 - (from.x + from.width / 2) * next.zoom,
							}
						: next,
					from,
				);
			});
		};
		settle();
		const observer = new ResizeObserver(settle);
		observer.observe(box);
		return () => observer.disconnect();
	}, [fitted, revealed, focus, first, start, width]);

	const pan = useCallback((x: number, y: number) => {
		moved.current = true;
		setView((now) => now && { ...now, x: now.x + x, y: now.y + y });
	}, []);

	const zoomTo = useCallback((by: number, at?: Point) => {
		const box = room.current;
		if (!box) return;
		moved.current = true;
		const { x, y } = at ?? {
			x: box.clientWidth / 2,
			y: box.clientHeight / 2,
		};
		setView((now) => {
			if (!now) return now;
			const zoom = within(now.zoom * by, LEAST, MOST);
			const ratio = zoom / now.zoom;
			return {
				zoom,
				x: x - (x - now.x) * ratio,
				y: y - (y - now.y) * ratio,
			};
		});
	}, []);

	const showAll = () => {
		moved.current = false;
		setView(fitted(LEAST));
	};

	useEffect(() => {
		const box = room.current;
		if (!box) return;
		const onWheel = (event: WheelEvent) => {
			event.preventDefault();
			const { left, top } = box.getBoundingClientRect();
			const unit = pixelsOf(event, box.clientHeight);
			if (event.ctrlKey || event.metaKey)
				zoomTo(Math.exp(-event.deltaY * unit * 0.01), {
					x: event.clientX - left,
					y: event.clientY - top,
				});
			else pan(-event.deltaX * unit, -event.deltaY * unit);
		};
		box.addEventListener("wheel", onWheel, { passive: false });
		return () => box.removeEventListener("wheel", onWheel);
	}, [zoomTo, pan]);

	const pointOf = (event: PointerEvent): Point => {
		const { left = 0, top = 0 } = room.current?.getBoundingClientRect() ?? {};
		return { x: event.clientX - left, y: event.clientY - top };
	};
	const onMove = (event: PointerEvent) => {
		const last = fingers.current.get(event.pointerId);
		if (!last) return;
		const next = pointOf(event);
		if (!dragging.current && Math.hypot(next.x - last.x, next.y - last.y) < 5)
			return;
		dragging.current = true;
		room.current?.setPointerCapture(event.pointerId);
		const other = [...fingers.current].find(
			([id]) => id !== event.pointerId,
		)?.[1];
		fingers.current.set(event.pointerId, next);
		if (other) {
			const before = between(last, other);
			const after = between(next, other);
			zoomTo(after.apart / Math.max(1, before.apart), after);
			return;
		}
		pan(next.x - last.x, next.y - last.y);
	};
	const onLift = (event: PointerEvent) =>
		fingers.current.delete(event.pointerId);

	const onKey = (event: KeyboardEvent) => {
		if (event.target instanceof Element && event.target.closest(WRITES)) return;
		if (event.altKey || event.ctrlKey || event.metaKey) return;
		const way = KEYS[event.key];
		if (way) pan(way.x, way.y);
		else if (event.key === "+" || event.key === "=") zoomTo(STEP);
		else if (event.key === "-") zoomTo(1 / STEP);
		else if (event.key === "0") showAll();
		else return;
		event.preventDefault();
	};

	const onFocus = ({ target }: FocusEvent) => {
		const box = room.current;
		if (
			!box ||
			!view ||
			!drawing.current?.contains(target) ||
			!target.matches(":focus-visible")
		)
			return;
		box.scrollTo(0, 0);
		const { left, top } = box.getBoundingClientRect();
		const at = target.getBoundingClientRect();
		const place = {
			x: (at.left - left - view.x) / view.zoom,
			y: (at.top - top - view.y) / view.zoom,
			width: at.width / view.zoom,
			height: at.height / view.zoom,
		};
		setView((now) => now && revealed(now, place));
	};

	return (
		<section
			ref={room}
			aria-label={label}
			onKeyDown={onKey}
			onFocus={onFocus}
			onPointerDownCapture={(event) => {
				if (fingers.current.size === 0) dragging.current = false;
				fingers.current.set(event.pointerId, pointOf(event));
			}}
			onPointerMove={onMove}
			onPointerUp={onLift}
			onPointerCancel={onLift}
			onPointerLeave={onLift}
			onClickCapture={(event) => {
				if (!dragging.current) return;
				dragging.current = false;
				event.stopPropagation();
				event.preventDefault();
			}}
			className="relative h-full cursor-grab touch-none select-none overflow-hidden bg-page active:cursor-grabbing"
		>
			{view && (
				<div
					aria-hidden
					className="absolute inset-0 bg-[radial-gradient(var(--pressed)_1.25px,transparent_1.25px)]"
					style={{
						backgroundSize: `${DOTS}px ${DOTS}px`,
						backgroundPosition: `${view.x}px ${view.y}px`,
					}}
				/>
			)}
			{view && (
				<div
					ref={drawing}
					className="absolute top-0 left-0 origin-top-left"
					style={{
						width,
						height,
						transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
					}}
				>
					{children(view.zoom, {
						from: -view.x / view.zoom,
						to: ((room.current?.clientWidth ?? 0) - view.x) / view.zoom,
					})}
				</div>
			)}
			<div className="absolute right-3 bottom-3 flex items-center gap-2 @min-[900px]/app:right-4 @min-[900px]/app:bottom-4">
				{tools}
				<div className="flex rounded-xl bg-page p-1 shadow-(--overlay)">
					<span className="hidden @min-[900px]/app:flex">
						<IconButton
							icon="Minus"
							label="Zoom out"
							onAct={() => zoomTo(1 / STEP)}
						/>
						<IconButton
							icon="Plus"
							label="Zoom in"
							onAct={() => zoomTo(STEP)}
						/>
					</span>
					<Press
						act={{ label: "Show all", onAct: showAll }}
						named
						className="reach relative inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-ink-2 transition hover:bg-surface hover:text-ink"
					>
						<Icon name="Maximize" />
					</Press>
				</div>
			</div>
		</section>
	);
}
