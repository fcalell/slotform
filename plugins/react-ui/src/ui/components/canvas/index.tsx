import {
	createViewport,
	definePrimitive,
	isComposing,
	type Viewport,
} from "@ui-sdk/core";
import { usePart, usePrimitive } from "@ui-sdk/react/primitive";
import {
	type FocusEvent,
	type KeyboardEvent,
	type ReactNode,
	use,
	useCallback,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { UiLocale } from "../../lib/locale.ts";
import { ButtonIcon } from "../button/index.tsx";
import { Press } from "../button/press.tsx";
import { Icon } from "../icon/index.tsx";

/** A place on the board, in its own pixels. */
export interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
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

const KEYS: Record<string, Point> = {
	ArrowLeft: { x: PAN, y: 0 },
	ArrowRight: { x: -PAN, y: 0 },
	ArrowUp: { x: 0, y: PAN },
	ArrowDown: { x: 0, y: -PAN },
};

const WRITES = "input, textarea, select, [contenteditable]";

const INTERACTIVE = `${WRITES}, a[href], button, summary, [tabindex], [role="button"], [role="link"]`;

interface CanvasState {
	view?: Viewport;
}

const canvas = definePrimitive({
	name: "canvas",
	options: { moved: "callback" },
	state: (_: { moved: () => void }): CanvasState => ({}),
	api: (context) =>
		createViewport(context, {
			key: "view",
			surface: () => context.element("root"),
			minZoom: () => LEAST,
			maxZoom: () => MOST,
			set: (view, { reason }) => {
				if (reason !== "imperative" && reason !== "focus-in")
					context.options().moved();
				context.store.set({ view });
				return true;
			},
		}),
	slots: (slot) => ({
		root: slot<{ onResize: (box: HTMLElement) => void }, CanvasState>({
			props: { onResize: "callback" },
			state: (state) => state,
			bind: (box, part) => {
				const onWheel = (event: WheelEvent) => {
					if (
						event.defaultPrevented ||
						(event.target instanceof Element && event.target.closest(WRITES))
					)
						return;
					part.api.wheel(event);
				};
				const observer = new ResizeObserver(() => part.props.onResize(box));
				observer.observe(box);
				box.addEventListener("wheel", onWheel, { passive: false });
				return () => {
					observer.disconnect();
					box.removeEventListener("wheel", onWheel);
				};
			},
			on: {
				pointerdown: (event, { api, el }) => {
					if (
						!(event.target instanceof Element) ||
						!el?.contains(event.target) ||
						el.contains(event.target.closest(INTERACTIVE))
					)
						return;
					api.pointerdown(event);
				},
			},
		}),
	}),
});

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
	const { labels } = use(UiLocale);
	const room = useRef<HTMLElement>(null);
	const drawing = useRef<HTMLDivElement>(null);
	const moved = useRef(false);
	const handle = usePrimitive(canvas, {
		moved: () => {
			moved.current = true;
		},
	});
	const { api, instance } = handle;
	const [wide, setWide] = useState(0);
	const { width, height } = board;

	const fit = useCallback(
		(box: HTMLElement, least: number, from?: Box) => {
			api.fit(
				{ left: 0, top: 0, right: width, bottom: height },
				{ padding: EDGE, maxZoom: most },
			);
			if (api.get().zoom < least) api.zoomTo(Math.min(least, most));
			const { x, y, zoom } = api.get();
			const center = from && width * zoom > box.clientWidth - 2 * EDGE;
			api.setViewport({
				zoom,
				x: center
					? box.clientWidth / 2 - (from.x + from.width / 2) * zoom
					: Math.max(EDGE, x),
				y: Math.max(EDGE + clear, y),
			});
		},
		[api, width, height, most, clear],
	);

	const reveal = useCallback(
		({ x, y, width, height }: Box) => {
			const box = room.current;
			if (!box) return;
			const { zoom } = api.get();
			const left = width * zoom > box.clientWidth ? EDGE * 3 : EDGE;
			const top =
				clear + (height * zoom > box.clientHeight - clear ? EDGE * 3 : EDGE);
			const roomX = Math.max(0, box.clientWidth - left - EDGE) / zoom;
			const roomY = Math.max(0, box.clientHeight - top - TOOLS) / zoom;
			api.reveal(
				{
					left: x,
					top: y,
					right: x + Math.min(width, roomX),
					bottom: y + Math.min(height, roomY),
				},
				{
					padding: {
						left,
						right: EDGE,
						top,
						bottom: TOOLS,
					},
				},
			);
		},
		[api, clear],
	);

	const settle = useCallback(
		(box: HTMLElement) => {
			const next = box.clientWidth;
			if (!next) return;
			const resized = wide !== next;
			if (resized) setWide(next);
			if (
				instance.get().view &&
				(moved.current || (!resized && (focus || first)))
			) {
				if (focus) reveal(focus);
				return;
			}
			const from = focus ?? first;
			fit(box, start, from);
			if (from) reveal(from);
		},
		[fit, focus, first, start, reveal, instance, wide],
	);
	useLayoutEffect(() => {
		if (room.current) settle(room.current);
	}, [settle]);

	const zoomTo = (factor: number) => {
		moved.current = true;
		api.zoomBy(factor);
	};
	const showAll = () => {
		moved.current = false;
		if (room.current) fit(room.current, LEAST);
	};

	const onKey = (event: KeyboardEvent) => {
		if (
			!(event.target instanceof Element) ||
			!event.currentTarget.contains(event.target) ||
			event.target.closest(WRITES)
		)
			return;
		if (
			event.defaultPrevented ||
			isComposing(event) ||
			event.altKey ||
			event.ctrlKey ||
			event.metaKey
		)
			return;
		const way = KEYS[event.key];
		if (way) {
			moved.current = true;
			api.panBy(way.x, way.y);
		} else if (event.key === "+" || event.key === "=") zoomTo(STEP);
		else if (event.key === "-") zoomTo(1 / STEP);
		else if (event.key === "0") showAll();
		else return;
		event.preventDefault();
	};

	const onFocus = ({ target }: FocusEvent) => {
		const box = room.current;
		if (
			!box ||
			!instance.get().view ||
			!drawing.current?.contains(target) ||
			!target.matches(":focus-visible")
		)
			return;
		box.scrollTo(0, 0);
		const { left, top, right, bottom } = api.rectOf(target);
		reveal({ x: left, y: top, width: right - left, height: bottom - top });
	};

	return usePart(
		handle,
		"root",
		{ onResize: settle },
		{
			ref: room,
			"aria-label": label,
			onKeyDown: onKey,
			onFocus,
			className:
				"relative h-full cursor-grab touch-none select-none overflow-hidden bg-page active:cursor-grabbing",
			children: ({ view }) => (
				<>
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
								to: (wide - view.x) / view.zoom,
							})}
						</div>
					)}
					<div className="absolute right-3 bottom-3 flex items-center gap-2 @min-[900px]/app:right-4 @min-[900px]/app:bottom-4">
						{tools}
						<div className="flex rounded-xl bg-page p-1 shadow-(--overlay)">
							<span className="hidden any-pointer-fine:flex">
								<ButtonIcon
									icon="Minus"
									label={labels.zoomOut}
									onAct={() => zoomTo(1 / STEP)}
								/>
								<ButtonIcon
									icon="Plus"
									label={labels.zoomIn}
									onAct={() => zoomTo(STEP)}
								/>
							</span>
							<Press
								act={{ label: labels.showAll, onAct: showAll }}
								named
								className="reach relative inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-ink-2 transition hover:bg-surface hover:text-ink"
							>
								<Icon name="Maximize" />
							</Press>
						</div>
					</div>
				</>
			),
		},
		"section",
	);
}
