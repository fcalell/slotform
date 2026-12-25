import type { CanvasNode, CanvasPoint } from "@slotform/ui-core/descriptors";
import { edgeDepth } from "@slotform/ui-core/drag";
import type { Box, Size } from "./geometry.ts";

const ORIGIN: CanvasPoint = { x: 0, y: 0 };

export interface Places {
	live: ReadonlyMap<string, CanvasPoint>;
	landed: ReadonlyMap<string, CanvasPoint>;
	computed?: ReadonlyMap<string, CanvasPoint>;
}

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

export interface Transform {
	x: number;
	y: number;
	k: number;
}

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

export const whole = <T extends CanvasPoint>(point: T): T => ({
	...point,
	x: Math.round(point.x),
	y: Math.round(point.y),
});

export const PITCH = 16;

const ARROWS: Record<string, CanvasPoint> = {
	ArrowLeft: { x: -1, y: 0 },
	ArrowRight: { x: 1, y: 0 },
	ArrowUp: { x: 0, y: -1 },
	ArrowDown: { x: 0, y: 1 },
};

export function keyStep(key: string, shift: boolean): CanvasPoint | undefined {
	const arrow = ARROWS[key];
	if (!arrow) return undefined;
	const step = shift ? PITCH : PITCH / 4;
	return { x: arrow.x * step, y: arrow.y * step };
}

export function wheelPan(wheel: {
	deltaX: number;
	deltaY: number;
	shiftKey: boolean;
}): CanvasPoint {
	return wheel.shiftKey && wheel.deltaX === 0
		? { x: wheel.deltaY, y: 0 }
		: { x: wheel.deltaX, y: wheel.deltaY };
}

export function autoPan(point: CanvasPoint, pane: Size): CanvasPoint {
	return {
		x: 0 - edgeDepth(point.x, 0, pane.width),
		y: 0 - edgeDepth(point.y, 0, pane.height),
	};
}

export const EXTENT: readonly [number, number] = [0.1, 2];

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

function clamp(start: number, size: number, extent: number, inset: number) {
	if (start < inset || extent - 2 * inset < size) return inset;
	return Math.min(start, extent - inset - size);
}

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

function centredTransform(box: Box, k: number, pane: Size): Transform {
	const centre = centreOf(box);
	return {
		k,
		x: pane.width / 2 - centre.x * k,
		y: pane.height / 2 - centre.y * k,
	};
}

export interface Clearance {
	left: number;
	bottom: number;
	stack: number;
}

export const NO_CLEARANCE: Clearance = { left: 0, bottom: 0, stack: 0 };

export const inStackRows = (
	top: number,
	bottom: number,
	pane: Size,
	stack: number,
): boolean => bottom > pane.height - stack && top < pane.height;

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

function cutAtStart(box: Box, transform: Transform): boolean {
	const left = box.x * transform.k + transform.x;
	return left < -0.5 && left + box.width * transform.k > 0.5;
}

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

export const FIT_FLOOR = ZOOM_TO_NODE;

export const OPEN_UNDER = 0.99;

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

const centred = (
	span: { start: number; size: number },
	space: { origin: number; extent: number },
	k: number,
): number => space.origin + (space.extent - span.size * k) / 2 - span.start * k;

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
	return Math.max(
		space.origin + space.extent - (span.start + span.size) * k,
		Math.min(first, wanted),
	);
}

export interface Parts {
	nodes: readonly Box[];
	icon?: { start: number; end: number };
}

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
		const left = inset - start.x * k;
		const right =
			start.width * k > pane.width - 2 * inset
				? left
				: pane.width - inset - (start.x + start.width) * k;
		if (Math.max(lo, left) <= Math.min(hi, right)) {
			lo = Math.max(lo, left);
			hi = Math.min(hi, right);
		}
		at = Math.min(hi, Math.max(lo, x));
	}
	const rows = parts.nodes.filter((node) =>
		inStackRows(
			node.y * k + y,
			(node.y + node.height) * k + y,
			pane,
			clear.stack,
		),
	);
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

export function withNames(box: Box, extra: number, k: number): Box {
	return { ...box, width: box.width + extra / k };
}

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
