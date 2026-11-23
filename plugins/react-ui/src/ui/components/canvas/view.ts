import type { CanvasNode, CanvasPoint } from "@slotform/ui-core/descriptors";
import { edgeDepth } from "@slotform/ui-core/drag";
import type { Box, Size } from "./geometry.ts";

const ORIGIN: CanvasPoint = { x: 0, y: 0 };

// The places a node's position can come from besides its own: a drag's live
// one, a landing's, and the layout's.
export interface Places {
	live: ReadonlyMap<string, CanvasPoint>;
	landed: ReadonlyMap<string, CanvasPoint>;
	computed?: ReadonlyMap<string, CanvasPoint>;
}

// Where a node stands: what the pointer holds beats what the consumer gave,
// which beats a landing, which beats the layout, which beats the origin.
export function place(
	node: Pick<CanvasNode, "id" | "position">,
	{ live, landed, computed }: Places,
): CanvasPoint {
	return (
		live.get(node.id) ??
		node.position ??
		landed.get(node.id) ??
		computed?.get(node.id) ??
		ORIGIN
	);
}

export function landAt(centre: CanvasPoint, size: Size): CanvasPoint {
	return { x: centre.x - size.width / 2, y: centre.y - size.height / 2 };
}

// Pure maths of the view: where the layer stands for a graph and a pane. A
// transform maps a flow point `p` to the pane point `p * k + (x, y)`.
export interface Transform {
	x: number;
	y: number;
	k: number;
}

// Whether a box of the flow stands whole inside the pane under the transform,
// inset by `inset` on every side.
export function inside(
	box: Box,
	transform: Transform,
	pane: Size,
	inset: number,
): boolean {
	const left = box.x * transform.k + transform.x;
	const top = box.y * transform.k + transform.y;
	return (
		left >= inset &&
		top >= inset &&
		left + box.width * transform.k <= pane.width - inset &&
		top + box.height * transform.k <= pane.height - inset
	);
}

// A transform, or a node's dropped position, at whole pixels:
// docs/architecture/plugins/react-ui.md, "Canvas".
export const whole = <T extends CanvasPoint>(point: T): T => ({
	...point,
	x: Math.round(point.x),
	y: Math.round(point.y),
});

// The dot grid's pitch, in flow pixels.
export const PITCH = 16;

const ARROWS: Record<string, CanvasPoint> = {
	ArrowLeft: { x: -1, y: 0 },
	ArrowRight: { x: 1, y: 0 },
	ArrowUp: { x: 0, y: -1 },
	ArrowDown: { x: 0, y: 1 },
};

// What an arrow key moves a focused node by, in flow pixels: a quarter of the
// grid's pitch, and with Shift four times that, one pitch. Undefined for any
// other key.
export function keyStep(key: string, shift: boolean): CanvasPoint | undefined {
	const arrow = ARROWS[key];
	if (!arrow) return undefined;
	const step = shift ? PITCH : PITCH / 4;
	return { x: arrow.x * step, y: arrow.y * step };
}

// A plain wheel's pan, in the wheel's own units: with Shift and no sideways
// delta (a mouse wheel off a Mac, where the system does not turn it) the
// vertical delta pans sideways.
export function wheelPan(wheel: {
	deltaX: number;
	deltaY: number;
	shiftKey: boolean;
}): CanvasPoint {
	return wheel.shiftKey && wheel.deltaX === 0
		? { x: wheel.deltaY, y: 0 }
		: { x: wheel.deltaX, y: wheel.deltaY };
}

// How deep a drag at `point` in the pane (pane pixels from its top left)
// stands in the pane's edge band on each axis, as the translate it asks of
// the view: toward 1 at the start edge, so the view moves right or down and
// what lies past that edge comes in, toward -1 at the end edge, 0 in the
// middle. A scroller's band and speed (`edgeDepth`, `edgeSpeed`), with the
// sign turned, since a pan moves the content where a scroll moves the view.
export function autoPan(point: CanvasPoint, pane: Size): CanvasPoint {
	return {
		x: 0 - edgeDepth(point.x, 0, pane.width),
		y: 0 - edgeDepth(point.y, 0, pane.height),
	};
}

// The scale a pan or zoom stays within; the lower end rises with the graph
// (`minZoomFor`).
export const EXTENT: readonly [number, number] = [0.1, 2];

// A node at its own size: the one zoom its tokens are drawn for, and the text
// floor's threshold.
export const ZOOM_TO_NODE = 1;

export const paneOf = (
	point: CanvasPoint,
	{ x, y, k }: Transform,
): CanvasPoint => ({
	x: point.x * k + x,
	y: point.y * k + y,
});

export const centreOf = (box: Box): CanvasPoint => ({
	x: box.x + box.width / 2,
	y: box.y + box.height / 2,
});

// The transform at scale `k` that keeps the flow point under `anchor` (a pane
// point) where it stands: the one zoom a tap, a button and a pinch share.
export function zoomAbout(
	transform: Transform,
	anchor: CanvasPoint,
	k: number,
): Transform {
	const ratio = k / transform.k;
	return {
		k,
		x: anchor.x - (anchor.x - transform.x) * ratio,
		y: anchor.y - (anchor.y - transform.y) * ratio,
	};
}

// Where a span of `size` starting at `start` stands within a pane's `extent`,
// inset on both ends: moved just enough to stand whole, or to the near end when
// it is longer than the room.
function clamp(start: number, size: number, extent: number, inset: number) {
	if (start < inset || extent - 2 * inset < size) return inset;
	return Math.min(start, extent - inset - size);
}

// The transform shifted just enough that the box (a box of the flow) stands whole
// in the pane, inset on every side; unchanged when it already does. A box larger
// than the pane keeps its top left in view.
export function shiftInto(
	box: Box,
	transform: Transform,
	pane: Size,
	inset: number,
): Transform {
	const { k } = transform;
	const left = box.x * k + transform.x;
	const top = box.y * k + transform.y;
	return {
		k,
		x: transform.x + clamp(left, box.width * k, pane.width, inset) - left,
		y: transform.y + clamp(top, box.height * k, pane.height, inset) - top,
	};
}

// The transform that puts the box's centre on the pane's centre at scale `k`.
function centredTransform(box: Box, k: number, pane: Size): Transform {
	const centre = centreOf(box);
	return {
		k,
		x: pane.width / 2 - centre.x * k,
		y: pane.height / 2 - centre.y * k,
	};
}

// How far the canvas's own chrome reaches in from the pane's left and bottom
// edges (the zoom stack and the act): a fitted graph stays outside it.
export interface Clearance {
	left: number;
	bottom: number;
	// How far the part against the left edge reaches up from the pane's bottom.
	stack: number;
}

export const NO_CLEARANCE: Clearance = { left: 0, bottom: 0, stack: 0 };

// Whether a span down the pane, `top` to `bottom` in pane pixels, stands in the
// rows the zoom stack reaches up the pane (`stack`, from its foot).
export const inStackRows = (
	top: number,
	bottom: number,
	pane: Size,
	stack: number,
): boolean => bottom > pane.height - stack && top < pane.height;

// Whether the box (a box of the flow) stands under the zoom stack's corner at
// the transform: in the columns `clear.left` reaches across and the rows
// `clear.stack` reaches up, each less `air`. The clearance keeps a `pair` of
// air round the stack; a test of the stack itself takes that pair off.
export function underStack(
	box: Box,
	transform: Transform,
	pane: Size,
	clear: Clearance,
	air = 0,
): boolean {
	const { k } = transform;
	const top = box.y * k + transform.y;
	return (
		box.x * k + transform.x < clear.left - air &&
		inStackRows(top, top + box.height * k, pane, clear.stack - air)
	);
}

// Whether the box (a box of the flow) is cut at the pane's start at the
// transform: it reaches past the start by more than half a pixel and shows
// more than half a pixel of itself.
function cutAtStart(box: Box, transform: Transform): boolean {
	const left = box.x * transform.k + transform.x;
	return left < -0.5 && left + box.width * transform.k > 0.5;
}

// The transform moved, at its scale, so the box (a box of the flow) stands
// clear of the zoom stack's corner (the columns `clear.left` reaches across,
// the rows `clear.stack` reaches up): past the stack where the pane holds the
// box there, inset from its end, else over it. Unchanged where the box already
// stands clear, or where neither move holds it whole.
export function clearOfStack(
	box: Box,
	transform: Transform,
	pane: Size,
	inset: number,
	clear: Clearance,
): Transform {
	if (!underStack(box, transform, pane, clear)) return transform;
	const { k } = transform;
	const left = box.x * k + transform.x;
	const bottom = (box.y + box.height) * k + transform.y;
	const top = pane.height - clear.stack;
	if (clear.left + box.width * k <= pane.width - inset)
		return { ...transform, x: transform.x + clear.left - left };
	if (box.height * k <= top - inset)
		return { ...transform, y: transform.y + top - bottom };
	return transform;
}

// Whether the box stands whole in the pane, inset, and clear of the zoom
// stack's corner at the transform (`clearOfStack` has nothing to move). It
// relies on `clearOfStack` returning the very object it was given when nothing
// moves, so the identity check below is the "nothing to move" test.
export function standsIn(
	box: Box,
	transform: Transform,
	pane: Size,
	inset: number,
	clear: Clearance,
): boolean {
	return (
		inside(box, transform, pane, inset) &&
		clearOfStack(box, transform, pane, inset, clear) === transform
	);
}

// Whether, at the transform, every card stands from the pane's start on and
// clear of the zoom stack's corner, or wholly before the start (the viewer's to
// pan to): none is cut at the start or covered by the controls.
function cleanAtStart(
	cards: readonly Box[],
	transform: Transform,
	pane: Size,
	clear: Clearance,
): boolean {
	return cards.every((card) => {
		const out = (card.x + card.width) * transform.k + transform.x <= 0.5;
		return (
			out ||
			(!cutAtStart(card, transform) &&
				!underStack(card, transform, pane, clear))
		);
	});
}

// The view, panned at its scale, that stands the box where the canvas's own
// chrome leaves room, every other card (`cards`, as drawn at that scale) whole
// at the pane's start and clear of the zoom stack, or wholly before the start.
// A box out of view is first centred on the middle of the room a fit fills
// (`space`), then moved clear of the stack's corner, so the controls never
// cover it. Where a card is then cut at the start or stands under the stack,
// the view moves across as little as it takes to clear them all with the box
// still standing: a card's start on the pane's inset or past the stack's
// column, or its end on the pane's start; where no such move holds the box, the
// box's place wins (`placeWins`). Its view is `from` itself where nothing
// moves.
export function standIn(
	box: Box,
	from: Transform,
	pane: Size,
	inset: number,
	clear: Clearance,
	cards: readonly Box[],
): { view: Transform; placeWins: boolean } {
	const { k } = from;
	const area = space(pane, inset, clear);
	const centre = centredTransform(box, k, area);
	const at = standsIn(box, from, pane, inset, clear)
		? from
		: clearOfStack(
				box,
				{ k, x: centre.x + area.x, y: centre.y + area.y },
				pane,
				inset,
				clear,
			);
	if (cleanAtStart(cards, at, pane, clear))
		return { view: at, placeWins: false };
	const moves = cards
		.flatMap((card) =>
			[inset, clear.left, -card.width * k].map((to) => to - card.x * k),
		)
		.map((x) => clearOfStack(box, { ...at, x }, pane, inset, clear))
		.filter(
			(view) =>
				standsIn(box, view, pane, inset, clear) &&
				cleanAtStart(cards, view, pane, clear),
		)
		.sort((a, b) => Math.abs(a.x - at.x) - Math.abs(b.x - at.x));
	const [move] = moves;
	return move
		? { view: move, placeWins: false }
		: { view: at, placeWins: true };
}

// The part of the pane a fit may fill: inset on every side, and past the
// chrome on the left and the bottom.
export function space(pane: Size, inset: number, clear: Clearance): Box {
	const x = Math.max(inset, clear.left);
	const bottom = Math.max(inset, clear.bottom);
	return {
		x,
		y: inset,
		width: pane.width - inset - x,
		height: pane.height - inset - bottom,
	};
}

// The scale a fit never goes under: the one at which a node draws its title
// and its line, its own size (`ZOOM_TO_NODE`, the text floor). A graph that
// holds only under it is fitted at it and cut at the far edge, so the words stay
// readable and the reader pans for the rest; a zoom by hand still goes under.
export const FIT_FLOOR = ZOOM_TO_NODE;

// The highest scale the opening view takes while a graph is drawn as its
// overview: just under the text floor, where a node is still a glyph.
export const OPEN_UNDER = 0.99;

// The scale an overview opens at: the highest one, no higher than `from`, at
// which what the graph draws takes no more than `room` px across (or down) at
// that scale, and no lower than `lowest`. `extent(k)` is what the graph takes on
// screen at scale `k`: the node centres stand `spread` flow units apart and
// everything else (a glyph, a frame's padding, a head, the last name) keeps its
// size on screen, so the extent is a constant plus `spread * k` and each step
// solves that line, measured again at the scale it gave (the frames grow in
// steps as the zoom moves). A graph that does not hold in the room at `lowest`
// opens at `lowest` anyway.
export function solveScale(
	extent: (k: number) => number,
	spread: number,
	space: number,
	lowest: number,
	from: number = OPEN_UNDER,
): number {
	let k = Math.max(lowest, from);
	for (let step = 0; step < 6; step++) {
		const taken = extent(k);
		if (taken <= space + 1e-6) return k;
		if (k <= lowest || spread <= 0) break;
		const next = (space - (taken - spread * k)) / spread;
		k = Math.max(lowest, Math.min(next, k - 1e-3));
	}
	return k;
}

// The offset that centres a span in the room on its axis, at scale `k`.
const centred = (
	span: { start: number; size: number },
	space: { origin: number; extent: number },
	k: number,
): number => space.origin + (space.extent - span.size * k) / 2 - span.start * k;

// Where a span of `size` stands on one axis of a room of `extent` from `origin`,
// as the offset the transform adds: centred when it fits, else its start
// (`start`, the span's own offset) at the room's start; and, with a `centre`
// (the graph's start node's, as an offset in the span), that centre on the
// room's, held so the span still covers the room's ends.
function framed(
	span: { start: number; size: number },
	space: { origin: number; extent: number },
	k: number,
	centre?: number,
): number {
	if (span.size * k <= space.extent) return centred(span, space, k);
	const first = space.origin - span.start * k;
	if (centre === undefined) return first;
	const wanted = space.origin + space.extent / 2 - centre * k;
	// The span's start may not pass the room's, nor its end stop short of it.
	return Math.max(
		space.origin + space.extent - (span.start + span.size) * k,
		Math.min(first, wanted),
	);
}

// What a graph holds that a framed view keeps clear: its nodes' boxes (kept
// clear of the zoom stack's corner) and where a node's icon stands across it,
// from and to its left edge: the part of a node the stack must leave clear where
// no offset clears whole nodes. A group head needs no room of its own: its
// words stand past the stack's column while its frame runs under or off it
// (`headShift`),
// so a framed view stays centred on its start node.
export interface Parts {
	nodes: readonly Box[];
	icon?: { start: number; end: number };
}

// The offset `x` of a framed graph (scale `k`, offset `y` down) moved where the
// parts ask. The start node stands whole in the pane, inset (or against its
// start where it is wider than that), at every offset this gives: the window
// it allows bounds every move below. The offset is moved clear of the chrome's
// corner, no node's box meeting the zoom stack's,
// to whichever of the offsets the graph may stand at (`lo` to `hi`: its far end
// at the room's, its start at the room's, within the start's window) is
// nearest, and where none clears whole nodes, to the nearest that leaves every
// node's icon clear. Where neither is, the offset stays.
function kept(
	x: number,
	view: { k: number; y: number; lo: number; hi: number },
	space: { inset: number; pane: Size; clear: Clearance },
	parts: Parts,
	start?: Box,
): number {
	const { k, y } = view;
	const { inset, pane, clear } = space;
	let { lo, hi } = view;
	let at = x;
	if (start) {
		// The start node stands at the pane's top, over the zoom stack's rows, so
		// its window is the pane's, inset, and not the room past the stack.
		const left = inset - start.x * k;
		const right =
			start.width * k > pane.width - 2 * inset
				? left
				: pane.width - inset - (start.x + start.width) * k;
		// The start's window within the graph's, unless the two do not meet.
		if (Math.max(lo, left) <= Math.min(hi, right)) {
			lo = Math.max(lo, left);
			hi = Math.min(hi, right);
		}
		at = Math.min(hi, Math.max(lo, x));
	}
	// The nodes in the rows the stack reaches up the pane.
	const rows = parts.nodes.filter((node) =>
		inStackRows(
			node.y * k + y,
			(node.y + node.height) * k + y,
			pane,
			clear.stack,
		),
	);
	// The offsets that put a node's part (its whole box, or the span `part` from
	// its left edge) in the stack's columns.
	const clearOf = (part?: { start: number; end: number }) => {
		const meets = rows.map((node) => {
			const from = node.x + (part?.start ?? 0);
			const to = node.x + (part?.end ?? node.width);
			return [-to * k, clear.left - from * k] as const;
		});
		const free = (offset: number) =>
			meets.every(([from, to]) => from >= offset || offset >= to);
		if (free(at)) return at;
		const options = [lo, hi, ...meets.flat()].filter(
			(offset) => Math.min(hi, Math.max(lo, offset)) === offset && free(offset),
		);
		return options.length === 0
			? undefined
			: options.reduce((best, one) =>
					Math.abs(best - at) > Math.abs(one - at) ? one : best,
				);
	};
	return (
		clearOf() ??
		(parts.icon === undefined ? undefined : clearOf(parts.icon)) ??
		at
	);
}

// The offset `y` of a framed graph moved up just far enough that the anchor (the
// graph's first node, or the running or failed one) stands whole in the room,
// never so far that its top leaves the room's.
function raised(
	y: number,
	anchor: Box | undefined,
	k: number,
	area: Box,
): number {
	if (!anchor) return y;
	const over = (anchor.y + anchor.height) * k + y - (area.y + area.height);
	if (over <= 0) return y;
	return Math.max(y - over, area.y - anchor.y * k);
}

// The transform that stands the bounds whole in the room the pane leaves,
// centred there, at the scale that fits and never above 1: a small graph keeps
// its own size. The scale never falls under `floor`: the opening view's is
// `FIT_FLOOR`, the text floor, and the Fit act's is the lowest scale the pan and
// zoom allow, so Fit shows the whole graph wherever that scale holds it. A graph
// that holds only under the floor is framed at its start instead, its top at
// the room's top and `start` (the box of the graph's first node), when it is
// wider than the room, at the room's middle, so a graph narrower than the room
// stays centred across. A framed view also keeps the
// start node whole and no node under the zoom stack's corner (`kept`).
export function fitTransform(
	bounds: Box,
	pane: Size,
	inset: number,
	clear: Clearance,
	start: Box | undefined,
	parts: Parts,
	floor: number = FIT_FLOOR,
): Transform {
	const area = space(pane, inset, clear);
	const fits = Math.min(
		1,
		area.width / bounds.width,
		area.height / bounds.height,
	);
	const k = Math.max(floor, fits);
	if (k === fits) {
		const centre = centredTransform(bounds, k, area);
		const y = centre.y + area.y;
		// The room's start is the chrome's column, which only a graph in the
		// stack's rows needs left clear: one that ends above them is centred
		// across the pane, a margin the same on both sides, never pushed against
		// the far one by a stack it does not stand over.
		const above =
			(bounds.y + bounds.height) * k + y <= pane.height - clear.stack;
		const x = above
			? (pane.width - bounds.width * k) / 2 - bounds.x * k
			: centre.x + area.x;
		return { k, x, y };
	}
	const y = raised(
		framed(
			{ start: bounds.y, size: bounds.height },
			{ origin: area.y, extent: area.height },
			k,
		),
		start,
		k,
		area,
	);
	const x = framed(
		{ start: bounds.x, size: bounds.width },
		{ origin: area.x, extent: area.width },
		k,
		start && start.x + start.width / 2,
	);
	return {
		k,
		x: kept(
			x,
			{
				k,
				y,
				lo: area.x + area.width - (bounds.x + bounds.width) * k,
				hi: area.x - bounds.x * k,
			},
			{ inset, pane, clear },
			parts,
			start,
		),
		y,
	};
}

// The box with room for the name that stands beside its last glyph: `extra`
// px on screen at scale `k`, in the flow's units.
export function withNames(box: Box, extra: number, k: number): Box {
	return { ...box, width: box.width + extra / k };
}

// Where a span of `size` starting at `start` stands along one axis of the room
// from `origin` for `extent`, as the offset the transform adds, at scale `k`:
// centred where it fits; else its start at the room's start, so the node nearest
// the start is never the one cut, and moved back only as far as the anchor needs
// to stand whole between `lo` and `hi` (its start winning where it is longer than
// that), never so far that the span's end leaves the room short.
function opened(
	span: { start: number; size: number },
	space: { origin: number; extent: number },
	k: number,
	anchor: { start: number; size: number } | undefined,
	window: { lo: number; hi: number },
): number {
	if (span.size * k <= space.extent) return centred(span, space, k);
	let offset = space.origin - span.start * k;
	if (anchor) {
		const end = (anchor.start + anchor.size) * k + offset;
		if (end > window.hi) offset -= end - window.hi;
		if (anchor.start * k + offset < window.lo)
			offset = window.lo - anchor.start * k;
	}
	return Math.max(
		space.origin + space.extent - (span.start + span.size) * k,
		offset,
	);
}

// The opening view of a graph drawn as its overview at scale `k`: `bounds` is
// what it draws (the glyphs, the frames and the last name, in flow units at that
// scale). Where that holds in the room past the zoom stack it is centred there,
// so nothing stands under the stack; where it does not (the scale is at its
// floor) the graph stands against the room's start, its top and its first column
// whole, and the viewer pans for the rest. The `anchor` (the first node, or the
// running or failed one) stands whole in the pane and clear of the stack.
export function overviewTransform(
	bounds: Box,
	k: number,
	pane: Size,
	inset: number,
	clear: Clearance,
	anchor: Box | undefined,
	nodes: readonly Box[],
): Transform {
	const area = space(pane, inset, clear);
	const view: Transform = {
		k,
		x: opened(
			{ start: bounds.x, size: bounds.width },
			{ origin: area.x, extent: area.width },
			k,
			anchor && { start: anchor.x, size: anchor.width },
			{ lo: inset, hi: pane.width - inset },
		),
		y: opened(
			{ start: bounds.y, size: bounds.height },
			{ origin: area.y, extent: area.height },
			k,
			anchor && { start: anchor.y, size: anchor.height },
			{ lo: inset, hi: area.y + area.height },
		),
	};
	const placed = anchor ? clearOfStack(anchor, view, pane, inset, clear) : view;
	return pastStack(nodes, placed, pane, inset, clear, anchor);
}

// The transform moved right, at its scale, just far enough that no node's box
// (`nodes`, the boxes the canvas draws: a glyph's box is its card's, wider than
// the glyph) stands in the zoom stack's columns where it reaches up the pane,
// as far as the anchor still stands whole in the pane, inset. The overview
// places its glyphs at the room's start, and the boxes round them reach back
// past it. Unchanged where every box already stands clear.
function pastStack(
	nodes: readonly Box[],
	view: Transform,
	pane: Size,
	inset: number,
	clear: Clearance,
	anchor?: Box,
): Transform {
	const { k } = view;
	let by = 0;
	for (const box of nodes)
		if (underStack(box, view, pane, clear))
			by = Math.max(by, clear.left - (box.x * k + view.x));
	if (anchor)
		by = Math.min(
			by,
			Math.max(0, pane.width - inset - (anchor.x + anchor.width) * k - view.x),
		);
	return by > 0 ? { ...view, x: view.x + by } : view;
}
