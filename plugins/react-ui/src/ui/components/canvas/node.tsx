import { cn } from "@slotform/ui-core/cn";
import type { CanvasNode, CanvasPoint } from "@slotform/ui-core/descriptors";
import { useWords } from "@slotform/ui-core/react/words";
import {
	CANVAS_PORT,
	CANVAS_PORT_HIT,
	canvasNode,
	canvasNodeGlyph,
	canvasNodeInk,
	canvasNodeMark,
	canvasNodeName,
	canvasNodeText,
	PATH_TONE,
} from "@slotform/ui-core/roster/canvas";
import { BLOCK_IN, FLOW_IN } from "@slotform/ui-core/roster/shared";
import { named } from "@slotform/ui-core/tokens";
import {
	type KeyboardEvent,
	type MouseEvent,
	type PointerEvent,
	type RefObject,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { IconButtonLink } from "../../atoms/button/glyph.tsx";
import { Icon } from "../../atoms/icon/index.tsx";
import { StatusBadge } from "../../atoms/row/badges.tsx";
import { StatusDot } from "../../atoms/status/dot.tsx";
import { Count } from "../count/index.tsx";
import { UNZOOM } from "./floor.ts";
import type { Size } from "./geometry.ts";
import { hit, keyboardFocus } from "./hit.ts";
import { client, heldAt, useLift } from "./lift.ts";
import { FOCUSED, HOVERED, type NodeLook } from "./look.ts";
import { keyStep } from "./view.ts";
import type { About, Viewport } from "./viewport.ts";

const BOX = "absolute flex items-center text-start select-none";
const OPENABLE =
	"pe-[calc(var(--spacing-control)+var(--spacing-gap)+var(--spacing-gap))]";
const OPEN_BOX =
	"absolute flex items-center justify-end pe-gap pointer-events-none";
const OPEN_ACT = "pointer-events-auto";
const MARK_BOX =
	"relative isolate flex shrink-0 items-center justify-center size-control";
const HELD = "outline-2 outline-selected-outline";
const GRAB = "cursor-grab active:cursor-grabbing";
const INVISIBLE = "invisible";
const FADED = "opacity-0 pointer-events-none";
const LIFTED = "z-1";
const TARGET = "bg-edge-strong";
const PORT_IN = "cursor-default";
const PORT_OUT = "cursor-crosshair";
const COLUMN = "flex flex-col flex-auto min-w-0";
const LINE = "truncate";
const LINE_TWO = "line-clamp-2 break-words";
const BADGE_ROW = "flex min-w-0";
const TRAILING = "flex flex-col items-end shrink-0 text-meta leading-meta";
const EDGE = "absolute inset-x-0 h-0 flex items-center justify-center";
const EDGE_TOP = "-top-px";
const EDGE_BOTTOM = "-bottom-px";
const HIT = "flex items-center justify-center shrink-0";
const GLYPH_BOX =
	"absolute flex items-center justify-center pointer-events-none";
const GLYPH =
	"relative flex items-center justify-center size-control pointer-events-auto select-none";
const OFF_MARK = "absolute inset-0 flex items-center justify-center";
const NAME = "absolute start-full top-1/2 -translate-y-1/2 ms-gap";
function useSize(
	id: string,
	report: (id: string, size: Size) => void,
): [HTMLElement | null, (element: HTMLElement | null) => void] {
	const [element, setElement] = useState<HTMLElement | null>(null);
	useLayoutEffect(() => {
		if (!element) return;
		const watch = new ResizeObserver(([entry]) => {
			const box = entry?.borderBoxSize[0];
			if (box && element.checkVisibility())
				report(id, { width: box.inlineSize, height: box.blockSize });
		});
		watch.observe(element);
		return () => watch.disconnect();
	}, [element, id, report]);
	return [element, setElement];
}

interface Placed {
	x: number;
	y: number;
	width?: number;
	height?: number;
}

const stop = (event: { stopPropagation(): void }) => event.stopPropagation();

const swallow = (event: MouseEvent) => {
	event.stopPropagation();
	event.preventDefault();
};

export interface NodeEdit {
	viewport: Viewport;
	region: RefObject<HTMLElement | null>;
	touch: boolean;
	draggable: boolean;
	liftable: boolean;
	ports: boolean;
	at: (id: string, point: CanvasPoint | null) => void;
	drop: (id: string, point: CanvasPoint) => void;
	linking: (
		from: string,
		to: CanvasPoint | null,
		target: string | null,
	) => void;
	onConnect?: (from: string, to: string | null) => void;
	about: (id: string) => About;
}

function useLanded(landing: boolean): boolean {
	const [was, setWas] = useState(landing);
	if (landing && !was) setWas(true);
	return was && !landing;
}

export function NodeView({
	node,
	look,
	box,
	landing,
	lifted,
	targeted,
	below,
	bare,
	edit,
	onSelect,
	onSize,
	onFocusVisible,
}: {
	node: CanvasNode;
	look: NodeLook;
	box: Placed;
	landing: boolean;
	lifted: boolean;
	targeted: boolean;
	below: boolean;
	bare: boolean;
	edit: NodeEdit;
	onSelect?: (id: string | null) => void;
	onSize: (id: string, size: Size) => void;
	onFocusVisible: (id: string) => void;
}) {
	const {
		viewport,
		region,
		touch,
		draggable,
		liftable,
		ports,
		at,
		drop,
		linking,
		onConnect,
		about,
	} = edit;
	const { id } = node;
	const [full, measure] = useSize(id, onSize);
	const arrived = useLanded(landing);
	const words = useWords();
	const lift = useLift({
		id,
		enabled: liftable,
		viewport,
		at,
		drop,
		place: () => ({ x: box.x, y: box.y }),
	});
	const held = useRef<{
		grab: CanvasPoint;
		from: CanvasPoint;
		target: HTMLElement;
	} | null>(null);
	const linked = useRef<CanvasPoint | null>(null);
	const moved = useRef(false);
	useEffect(
		() => () => {
			if (held.current || linked.current) viewport.edge(null);
		},
		[viewport],
	);
	const armed = useRef(false);
	const refocus = useRef(false);
	const figure = node.number ?? node.count;
	const lines = { line: node.line, off: words.off, warning: node.warning };
	const body = lines[look.shows];
	const status = look.status ? node.status : undefined;
	const part = (name: "overline" | "title" | "line", value: string) => (
		<span
			className={cn(
				canvasNodeText({ part: name, tone: look.tone }),
				name === "line" ? LINE_TWO : LINE,
			)}
		>
			{value}
		</span>
	);
	const { width, height } = box;
	const frame =
		width !== undefined && height !== undefined
			? { x: box.x, y: box.y, width, height }
			: null;
	const glyphed = below && frame !== null;
	const opens = look.role === "call" && node.href !== undefined;
	const movable = draggable || liftable;
	const focusable = onSelect !== undefined || movable;
	const classes = cn(
		canvasNode({ state: look.state, role: look.role, tone: look.surface }),
		canvasNodeInk({ tone: look.surface }),
		BOX,
		opens && OPENABLE,
		lift.lifted && HELD,
		onSelect && look.state === "rest" && HOVERED,
		focusable && FOCUSED,
		draggable && GRAB,
		lifted && LIFTED,
		landing && INVISIBLE,
		glyphed && FADED,
		arrived && !landing && BLOCK_IN,
	);
	const place = { left: box.x, top: box.y };

	useEffect(() => {
		if (below || !refocus.current) return;
		refocus.current = false;
		full?.focus();
	}, [below, full]);

	const unpan = (element: HTMLElement) => {
		if (touch) element.removeAttribute("data-no-pan");
	};
	const press = (event: PointerEvent<HTMLElement>) => {
		if (event.button !== 0) return;
		if (touch) event.currentTarget.setAttribute("data-no-pan", "");
		event.currentTarget.setPointerCapture(event.pointerId);
		const point = viewport.screenToFlow(client(event));
		held.current = {
			grab: { x: point.x - box.x, y: point.y - box.y },
			from: client(event),
			target: event.currentTarget,
		};
		moved.current = false;
	};
	const drag = (event: PointerEvent<HTMLElement>) => {
		const state = held.current;
		if (!state) return;
		if (event.clientX !== state.from.x || event.clientY !== state.from.y)
			moved.current = true;
		if (!moved.current) return;
		const follow = (point: CanvasPoint) =>
			at(id, heldAt(viewport, point, state.grab));
		follow(client(event));
		viewport.edge({ point: client(event), follow });
	};
	const release = (event: PointerEvent<HTMLElement>) => {
		const state = held.current;
		if (!state) return;
		held.current = null;
		viewport.edge(null);
		unpan(state.target);
		event.currentTarget.releasePointerCapture(event.pointerId);
		if (!moved.current) return;
		drop(id, heldAt(viewport, client(event), state.grab));
		armed.current = true;
		setTimeout(() => {
			armed.current = false;
		}, 0);
	};
	const cancel = () => {
		const state = held.current;
		if (!state) return;
		held.current = null;
		viewport.edge(null);
		unpan(state.target);
		at(id, null);
	};
	const guard = (event: MouseEvent) => {
		if (!armed.current) return;
		armed.current = false;
		swallow(event);
	};
	const handlers = (() => {
		if (draggable)
			return {
				"data-no-pan": "",
				onPointerDown: press,
				onPointerMove: drag,
				onPointerUp: release,
				onPointerCancel: cancel,
				onClickCapture: guard,
			};
		if (touch)
			return {
				"data-no-pan": lift.lifted ? "" : undefined,
				onPointerDown: (event: PointerEvent<HTMLElement>) => {
					lift.bind.onPointerDown(event);
					if (liftable && event.pointerType === "mouse") press(event);
				},
				onPointerMove: (event: PointerEvent<HTMLElement>) => {
					drag(event);
					lift.bind.onPointerMove(event);
				},
				onPointerUp: (event: PointerEvent<HTMLElement>) => {
					release(event);
					lift.bind.onPointerUp(event);
				},
				onPointerCancel: (event: PointerEvent<HTMLElement>) => {
					cancel();
					lift.bind.onPointerCancel(event);
				},
				onClickCapture: (event: MouseEvent) => {
					guard(event);
					lift.bind.onClickCapture(event);
				},
				onContextMenu: lift.bind.onContextMenu,
			};
		return {};
	})();

	const link = {
		press(event: PointerEvent<HTMLElement>) {
			stop(event);
			if (event.button !== 0) return;
			event.currentTarget.setPointerCapture(event.pointerId);
			linked.current = client(event);
			moved.current = false;
		},
		move(event: PointerEvent<HTMLElement>) {
			const from = linked.current;
			if (!from) return;
			if (event.clientX !== from.x || event.clientY !== from.y)
				moved.current = true;
			const target = region.current;
			if (!moved.current || !target) return;
			const follow = (point: CanvasPoint) =>
				linking(id, viewport.screenToFlow(point), hit(point, target).node);
			follow(client(event));
			viewport.edge({ point: client(event), follow });
		},
		release(event: PointerEvent<HTMLElement>) {
			if (!linked.current) return;
			linked.current = null;
			viewport.edge(null);
			event.currentTarget.releasePointerCapture(event.pointerId);
			linking(id, null, null);
			const target = region.current;
			if (!moved.current || !target) return;
			const found = hit(client(event), target);
			if (found.node !== null) onConnect?.(id, found.node);
			else if (found.ground) onConnect?.(id, null);
		},
		cancel() {
			if (!linked.current) return;
			linked.current = null;
			viewport.edge(null);
			linking(id, null, null);
		},
	};
	const reach = touch ? UNZOOM : undefined;
	const connectors =
		ports && !glyphed ? (
			<>
				<span className={cn(EDGE, EDGE_TOP)}>
					<span
						aria-hidden
						data-port="in"
						data-node={id}
						data-no-pan
						onPointerDown={stop}
						onClick={swallow}
						style={reach}
						className={cn(CANVAS_PORT_HIT, HIT, PORT_IN)}
					>
						<span className={cn(CANVAS_PORT, "shrink-0", targeted && TARGET)} />
					</span>
				</span>
				<span className={cn(EDGE, EDGE_BOTTOM)}>
					<span
						aria-hidden
						data-port="out"
						data-node={id}
						data-no-pan
						onPointerDown={link.press}
						onPointerMove={link.move}
						onPointerUp={link.release}
						onPointerCancel={link.cancel}
						onClick={swallow}
						style={reach}
						className={cn(CANVAS_PORT_HIT, HIT, PORT_OUT)}
					>
						<span className={cn(CANVAS_PORT, "shrink-0")} />
					</span>
				</span>
			</>
		) : null;

	const icon =
		look.role === "decision" ? (
			<span className={MARK_BOX}>
				<span
					aria-hidden
					className={canvasNodeGlyph({
						state: look.state,
						role: "decision",
						tone: look.surface,
					})}
				/>
				<Icon name={node.icon} fit="meta" />
			</span>
		) : (
			<Icon name={node.icon} fit="meta" />
		);
	const meta = (
		<>
			{status ? (
				<span className={BADGE_ROW}>
					<StatusBadge status={status} />
				</span>
			) : null}
			{body ? part("line", body) : null}
		</>
	);
	const content = (
		<>
			{icon}
			<span className={COLUMN}>
				{node.overline ? part("overline", node.overline) : null}
				{part("title", node.title)}
				{meta}
			</span>
			{figure === undefined && !look.warning ? null : (
				<span className={TRAILING}>
					{figure === undefined ? null : <Count value={figure} />}
					{look.warning ? <StatusDot tone="failed" /> : null}
				</span>
			)}
			{connectors}
		</>
	);
	const focused = keyboardFocus(id, onFocusVisible);
	const nudge = (event: KeyboardEvent<HTMLButtonElement>) => {
		const by = keyStep(event.key, event.shiftKey);
		if (!movable || !by) return;
		event.preventDefault();
		drop(id, { x: box.x + by.x, y: box.y + by.y });
	};
	const element = focusable ? (
		<button
			type="button"
			ref={measure}
			data-node={id}
			data-focus={id}
			data-lifted={lift.lifted ? "" : undefined}
			inert={glyphed}
			aria-hidden={glyphed || undefined}
			style={place}
			onClick={onSelect && (() => onSelect(id))}
			onKeyDown={nudge}
			onFocus={focused}
			className={classes}
			{...handlers}
		>
			{content}
		</button>
	) : (
		<div
			ref={measure}
			data-node={id}
			data-lifted={lift.lifted ? "" : undefined}
			inert={glyphed}
			aria-hidden={glyphed || undefined}
			style={place}
			className={classes}
			{...handlers}
		>
			{content}
		</div>
	);
	const glyph = glyphed ? (
		<div
			data-node={id}
			className={cn(GLYPH_BOX, FLOW_IN)}
			style={{
				left: frame.x,
				top: frame.y,
				width: frame.width,
				height: frame.height,
			}}
		>
			<button
				type="button"
				title={
					look.shows === "off" ? `${node.title}, ${words.off}` : node.title
				}
				data-focus={id}
				onClick={(event) => {
					refocus.current = event.detail === 0;
					viewport.zoomTo(about(id));
				}}
				onFocus={focused}
				onPointerDown={lift.bind.onPointerDown}
				onPointerMove={lift.bind.onPointerMove}
				onPointerUp={lift.bind.onPointerUp}
				onPointerCancel={lift.bind.onPointerCancel}
				onClickCapture={lift.bind.onClickCapture}
				style={UNZOOM}
				className={cn(
					GLYPH,
					PATH_TONE,
					canvasNodeInk({ tone: look.surface }),
					FOCUSED,
				)}
			>
				<span
					aria-hidden
					data-shape
					className={canvasNodeGlyph({
						state: look.state,
						role: look.role,
						tone: look.surface,
					})}
				/>
				<Icon name={node.icon} fit="body" />
				{look.shows === "off" ? (
					<span aria-hidden data-off className={OFF_MARK}>
						<Icon name="Slash" fit="body" />
					</span>
				) : null}
				{bare ? null : (
					<span
						data-name
						className={cn(canvasNodeName({ tone: look.tone }), NAME)}
					>
						{node.title}
					</span>
				)}
				{look.status && node.status ? (
					<span
						className={canvasNodeMark({ role: look.role, place: "status" })}
					>
						<StatusDot tone={node.status.tone} />
					</span>
				) : null}
				{look.warning ? (
					<span
						className={canvasNodeMark({ role: look.role, place: "warning" })}
					>
						<StatusDot tone="failed" />
					</span>
				) : null}
			</button>
		</div>
	) : null;
	const open =
		opens && !glyphed && frame !== null && node.href !== undefined ? (
			<div
				data-no-pan
				className={OPEN_BOX}
				style={{
					left: frame.x,
					top: frame.y,
					width: frame.width,
					height: frame.height,
				}}
			>
				<span className={OPEN_ACT}>
					<IconButtonLink
						icon="ArrowUpRight"
						label={named(words.open, node.title)}
						href={node.href}
					/>
				</span>
			</div>
		) : null;
	return (
		<>
			{element}
			{open}
			{glyph}
		</>
	);
}
