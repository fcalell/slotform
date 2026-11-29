import type {
	CanvasEdge,
	CanvasGroup,
	CanvasPoint,
} from "@slotform/ui-core/descriptors";

export interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
}

export interface Size {
	width: number;
	height: number;
}

export const hasRoom = (size: Size): boolean =>
	size.width > 0 && size.height > 0;

interface GroupTree {
	nodes: Map<string, string[]>;
	groups: Map<string, string[]>;
	parent: Map<string, string>;
	roots: string[];
}

export function groupTree(
	groups: readonly CanvasGroup[],
	nodeIds: ReadonlySet<string>,
): GroupTree {
	const known = new Set(groups.map((group) => group.id));
	const parent = new Map<string, string>();
	const nodes = new Map<string, string[]>();
	const held = new Map<string, string[]>();
	const within = (id: string, ancestor: string): boolean => {
		for (let at: string | undefined = id; at; at = parent.get(at)) {
			if (at === ancestor) return true;
		}
		return false;
	};
	for (const group of groups) {
		nodes.set(group.id, []);
		held.set(group.id, []);
	}
	for (const group of groups) {
		for (const id of group.holds) {
			if (parent.has(id)) continue;
			if (nodeIds.has(id)) {
				parent.set(id, group.id);
				nodes.get(group.id)?.push(id);
			} else if (known.has(id) && !within(group.id, id)) {
				parent.set(id, group.id);
				held.get(group.id)?.push(id);
			}
		}
	}
	return {
		nodes,
		groups: held,
		parent,
		roots: groups.map((group) => group.id).filter((id) => !parent.has(id)),
	};
}

export function emptyGroups(
	groups: readonly CanvasGroup[],
	nodeIds: ReadonlySet<string>,
): string[] {
	const tree = groupTree(groups, nodeIds);
	return groups
		.map((group) => group.id)
		.filter(
			(id) =>
				tree.nodes.get(id)?.length === 0 && tree.groups.get(id)?.length === 0,
		);
}

export function hollowRow(
	ids: readonly string[],
	nodes: Iterable<Box>,
	size: Size,
	{ gap, drop }: { gap: number; drop: number },
): Map<string, Box> {
	let left = Number.POSITIVE_INFINITY;
	let bottom = Number.NEGATIVE_INFINITY;
	for (const box of nodes) {
		left = Math.min(left, box.x);
		bottom = Math.max(bottom, box.y + box.height);
	}
	const out = new Map<string, Box>();
	if (left === Number.POSITIVE_INFINITY) return out;
	ids.forEach((id, index) => {
		out.set(id, {
			x: left + index * (size.width + gap),
			y: bottom + drop,
			...size,
		});
	});
	return out;
}

function groupBoxes(
	groups: readonly CanvasGroup[],
	boxes: ReadonlyMap<string, Box>,
	{
		pad,
		head,
		left: lefts = new Map(),
	}: { pad: number; head: number; left?: ReadonlyMap<string, number> },
	reach: ReadonlyMap<string, number> = new Map(),
): Map<string, Box> {
	const tree = groupTree(groups, new Set(boxes.keys()));
	const out = new Map<string, Box>();
	const frame = (id: string): Box | undefined => {
		if (out.has(id)) return out.get(id);
		const own = boxes.get(id);
		if (own) {
			out.set(id, own);
			return own;
		}
		const parts = [
			...(tree.nodes.get(id) ?? []).map((node) => boxes.get(node)),
			...(tree.groups.get(id) ?? []).map(frame),
		].filter((box): box is Box => box !== undefined);
		if (parts.length === 0) return undefined;
		const left = Math.min(...parts.map((box) => box.x));
		const top = Math.min(...parts.map((box) => box.y));
		const right = Math.max(
			...parts.map((box) => box.x + box.width),
			reach.get(id) ?? -Infinity,
		);
		const bottom = Math.max(...parts.map((box) => box.y + box.height));
		const inset = Math.max(lefts.get(id) ?? pad, pad);
		const box = {
			x: left - inset,
			y: top - pad - head,
			width: right - left + inset + pad,
			height: bottom - top + 2 * pad + head,
		};
		out.set(id, box);
		return box;
	};
	for (const group of groups) frame(group.id);
	return out;
}

export function spreadBoxes(
	boxes: ReadonlyMap<string, Box>,
	groups: readonly CanvasGroup[],
	{
		pad,
		head,
		left,
		grow,
	}: {
		pad: number;
		head: number;
		left?: ReadonlyMap<string, number>;
		grow: number;
	},
): Map<string, Box> {
	if (grow <= 1) return new Map(boxes);
	const top = (head + pad) * (grow - 1);
	const foot = pad * (grow - 1);
	const frames = groupBoxes(groups, boxes, { pad, head, left });
	const out = new Map<string, Box>();
	for (const [id, box] of boxes) {
		const centre = box.y + box.height / 2;
		let by = 0;
		for (const [group, frame] of frames) {
			if (group === id) continue;
			if (frame.y < centre) by += top;
			if (frame.y + frame.height < centre) by += foot;
		}
		out.set(id, {
			...box,
			y: box.y + by,
			height: box.height + (frames.has(id) ? top + foot : 0),
		});
	}
	return out;
}

export function leftPads(
	groups: readonly CanvasGroup[],
	reach: ReadonlyMap<string, number>,
	{ pad, pair, width }: { pad: number; pair: number; width: number },
): Map<string, number> {
	const out = new Map<string, number>();
	for (const { id } of groups) {
		const need = (reach.get(id) ?? 0) + pair - width / 2;
		if (need > pad) out.set(id, Math.ceil(need));
	}
	return out;
}

const headBand = (frame: Box, head: number): Box => ({
	...frame,
	height: head,
});

export const overlaps = (a: Box, b: Box): boolean =>
	a.x < b.x + b.width &&
	b.x < a.x + a.width &&
	a.y < b.y + b.height &&
	b.y < a.y + a.height;

export const ARROW = 8;

export const ARROW_REF = 7;

const PIXEL_CENTRE = 0.5;

interface Leg {
	x: number;
	top: number;
	bottom: number;
}

export interface Route {
	points: CanvasPoint[];
	label?: Box;
	arrow: Box;
}

export interface Routes {
	routes: Map<string, Route>;
	frames: Map<string, Box>;
	bounds: Box;
}

interface RouteInput {
	boxes: ReadonlyMap<string, Box>;
	edges: readonly Pick<CanvasEdge, "id" | "from" | "to">[];
	back: readonly string[];
	groups: readonly CanvasGroup[];
	labels: ReadonlyMap<string, Size>;
	head: number;
	pad: number;
	left?: ReadonlyMap<string, number>;
	pair: number;
	ports: boolean;
	port: number;
}

const same = (a: CanvasPoint, b: CanvasPoint) => a.x === b.x && a.y === b.y;

export function cleanPoints(points: readonly CanvasPoint[]): CanvasPoint[] {
	let out = [...points];
	let changed = true;
	while (changed) {
		changed = false;
		for (let i = 1; i < out.length; i++) {
			const before = out[i - 1];
			const at = out[i];
			const after = out[i + 1];
			if (!before || !at) continue;
			const repeated = same(before, at);
			const straight =
				after !== undefined &&
				(at.x - before.x) * (after.y - at.y) ===
					(at.y - before.y) * (after.x - at.x);
			if (repeated || straight) {
				out = out.filter((_, index) => index !== i);
				changed = true;
				break;
			}
		}
	}
	return out;
}

export function bendRoute(
	from: CanvasPoint,
	to: CanvasPoint,
	pair: number,
	bend: number = from.y + pair,
): CanvasPoint[] {
	if (from.x === to.x) return [from, to];
	const y = to.y < from.y + 2 * pair ? (from.y + to.y) / 2 : bend;
	return [from, { x: from.x, y }, { x: to.x, y }, to];
}

export function verticalLegs(points: readonly CanvasPoint[]): Leg[] {
	const legs: Leg[] = [];
	points.forEach((point, index) => {
		const next = points[index + 1];
		if (next && next.x === point.x && next.y !== point.y)
			legs.push({
				x: point.x,
				top: Math.min(point.y, next.y),
				bottom: Math.max(point.y, next.y),
			});
	});
	return legs;
}

export function crosses(a: CanvasPoint, b: CanvasPoint, box: Box): boolean {
	return (
		Math.max(a.x, b.x) > box.x &&
		Math.min(a.x, b.x) < box.x + box.width &&
		Math.max(a.y, b.y) > box.y &&
		Math.min(a.y, b.y) < box.y + box.height
	);
}

function alone(leg: Leg, others: readonly Leg[]): Leg[] {
	const taken = others
		.filter((o) => o.x === leg.x && o.top < leg.bottom && o.bottom > leg.top)
		.sort((a, b) => a.top - b.top);
	const out: Leg[] = [];
	let at = leg.top;
	for (const o of taken) {
		if (o.top > at) out.push({ x: leg.x, top: at, bottom: o.top });
		at = Math.max(at, o.bottom);
	}
	if (at < leg.bottom) out.push({ x: leg.x, top: at, bottom: leg.bottom });
	return out;
}

const length = (leg: Leg) => leg.bottom - leg.top;

export function routeEdges(input: RouteInput): Routes {
	const { boxes, edges, back, groups, labels, head, pad, left, pair } = input;
	const ring = input.ports
		? input.port / 2 + (ARROW - ARROW_REF) + PIXEL_CENTRE
		: 0;
	const framed = new Set(groups.map((group) => group.id));
	const tree = groupTree(groups, new Set(boxes.keys()));
	const reach = new Map<string, number>();
	let frames = groupBoxes(groups, boxes, { pad, head, left }, reach);
	const routes = new Map<string, Route>();

	const holders = (id: string): string[] => {
		const out: string[] = [];
		for (let at = tree.parent.get(id); at; at = tree.parent.get(at))
			out.push(at);
		return out;
	};
	const depth = (group: string | undefined) =>
		group === undefined ? -1 : holders(group).length;

	const byId = new Map(edges.map((edge) => [edge.id, edge]));
	const placed = back.flatMap((id) => {
		const edge = byId.get(id);
		if (!edge || !boxes.has(edge.from) || !boxes.has(edge.to)) return [];
		const ends = holders(edge.to);
		const scope = holders(edge.from).find((group) => ends.includes(group));
		return [{ edge, scope }];
	});
	const order = [
		...placed
			.filter(({ scope }) => scope !== undefined)
			.sort((a, b) => depth(b.scope) - depth(a.scope)),
		...placed.filter(({ scope }) => scope === undefined),
	];

	const corridors: { x: number; top: number; bottom: number; width: number }[] =
		[];
	for (const { edge, scope } of order) {
		const source = boxes.get(edge.from);
		const target = boxes.get(edge.to);
		if (!source || !target) continue;
		const loop = edge.from === edge.to;
		const fromY = source.y + source.height / (loop ? 4 : 2);
		const toY = loop
			? source.y + (source.height * 3) / 4
			: target.y + target.height / 2;
		const top = Math.min(fromY, toY);
		const bottom = Math.max(fromY, toY);
		const label = labels.get(edge.id);
		const width = label?.width ?? 0;
		const meets = (box: Box) => box.y <= bottom && box.y + box.height >= top;

		const clears = ([id]: [string, Box]) =>
			scope === undefined || holders(id).includes(scope);
		let x =
			Math.max(
				source.x + source.width,
				target.x + target.width,
				...[...boxes, ...frames]
					.filter(clears)
					.map(([, box]) => box)
					.filter(meets)
					.map((box) => box.x + box.width),
			) +
			(ARROW + pair);
		for (const c of corridors) {
			if (c.top <= bottom && c.bottom >= top)
				x = Math.max(x, c.x + Math.max(c.width, width) + 2 * pair);
		}
		corridors.push({ x, top, bottom, width });
		if (scope !== undefined) {
			reach.set(
				scope,
				Math.max(reach.get(scope) ?? -Infinity, Math.ceil(x + pair + width)),
			);
			frames = groupBoxes(groups, boxes, { pad, head, left }, reach);
		}
		const points = cleanPoints([
			{ x: source.x + source.width, y: fromY },
			{ x, y: fromY },
			{ x, y: toY },
			{ x: target.x + target.width, y: toY },
		]);
		routes.set(edge.id, {
			points,
			label: label && {
				x: x + pair,
				y: toY < fromY ? fromY - pair - label.height : fromY + pair,
				...label,
			},
			arrow: {
				x: target.x + target.width,
				y: toY - ARROW / 2,
				width: ARROW,
				height: ARROW,
			},
		});
	}

	const bands = [...frames].map(([id, frame]) => ({
		id,
		band: headBand(frame, head),
	}));
	const solids = [...boxes.values(), ...frames.values()];
	const over = (y: number) =>
		solids.map((box) => box.y + box.height).filter((bottom) => bottom <= y);
	const forward = edges.filter(
		(edge) =>
			!back.includes(edge.id) && boxes.has(edge.from) && boxes.has(edge.to),
	);
	for (const edge of forward) {
		const source = boxes.get(edge.from);
		const target = boxes.get(edge.to);
		if (!source || !target) continue;
		const from = {
			x: source.x + source.width / 2,
			y: source.y + source.height,
		};
		const to = { x: target.x + target.width / 2, y: target.y };
		const end = { x: to.x, y: to.y - (framed.has(edge.to) ? 0 : ring) };
		const ends = new Set([edge.from, edge.to]);
		const heldByEnd = new Set([...ends].flatMap(holders));
		const blocks = (a: CanvasPoint, b: CanvasPoint): Box | undefined =>
			[...boxes].find(
				([id, box]) => !ends.has(id) && crosses(a, b, box),
			)?.[1] ??
			bands.find(({ id, band }) => !heldByEnd.has(id) && crosses(a, b, band))
				?.band;
		const above = Math.max(from.y, ...over(to.y));
		const chip = labels.get(edge.id);
		const space = chip ? chip.height + 2 * pair + ARROW : 0;
		const gap = Math.max(
			above + pair,
			Math.min((above + to.y) / 2, to.y - space),
		);
		let bend: number | undefined;
		let points: CanvasPoint[] | undefined;
		if (from.x !== to.x && end.y >= from.y + 2 * pair) {
			bend = from.y + pair;
			if (blocks({ x: to.x, y: bend }, to)) bend = gap;
		} else if (
			from.x === to.x &&
			to.y >= from.y + 2 * pair &&
			blocks(from, to)
		) {
			const top = from.y + pair;
			let x = from.x;
			for (
				let met = blocks({ x, y: top }, { x, y: gap });
				met;
				met = blocks({ x, y: top }, { x, y: gap })
			)
				x = met.x + met.width + ARROW + pair;
			points = [
				from,
				{ x: from.x, y: top },
				{ x, y: top },
				{ x, y: gap },
				{
					x: to.x,
					y: gap,
				},
				end,
			];
		}
		routes.set(edge.id, {
			points: cleanPoints(points ?? bendRoute(from, end, pair, bend)),
			arrow: {
				x: end.x - ARROW / 2,
				y: end.y - ARROW,
				width: ARROW,
				height: ARROW,
			},
		});
	}

	const chips = [...routes.values()].flatMap((route) =>
		route.label ? [route.label] : [],
	);
	const nodes = [...boxes.values()];
	const meetsChip = (box: Box) =>
		[...chips, ...nodes].find(
			(chip) =>
				box.x < chip.x + chip.width + pair &&
				chip.x < box.x + box.width + pair &&
				box.y < chip.y + chip.height + pair &&
				chip.y < box.y + box.height + pair,
		);
	const lines = [...routes.values()].flatMap(({ points }) =>
		points.slice(1).map((to, index) => {
			const from = points[index] ?? to;
			return {
				from,
				to,
				box: union([
					{ ...from, width: 0, height: 0 },
					{ ...to, width: 0, height: 0 },
				]),
			};
		}),
	);
	const bordered = (box: Box): Box | undefined => {
		const near = {
			x: box.x - pair,
			y: box.y - pair,
			width: box.width + 2 * pair,
			height: box.height + 2 * pair,
		};
		for (const frame of frames.values()) {
			const band = headBand(frame, head);
			if (overlaps(box, band)) return band;
			const right = frame.x + frame.width;
			const bottom = frame.y + frame.height;
			const across = near.x < right && frame.x < near.x + near.width;
			const down = near.y < bottom && frame.y < near.y + near.height;
			if (!across || !down) continue;
			const sides = [frame.y, bottom].filter(
				(y) => near.y < y && y < near.y + near.height,
			);
			const top = sides[0];
			if (top !== undefined)
				return { x: frame.x, y: top, width: frame.width, height: 0 };
			const edges = [frame.x, right].filter(
				(x) => near.x < x && x < near.x + near.width,
			);
			if (edges.length > 0) return frame;
		}
		return undefined;
	};
	const meets = (box: Box) =>
		meetsChip(box) ??
		bordered(box) ??
		lines.find(({ from, to }) => crosses(from, to, box))?.box;
	const down = (
		leg: Leg,
		label: Size,
		side: "right" | "left",
	): Box | undefined => {
		const x = side === "right" ? leg.x + pair : leg.x - pair - label.width;
		const box = { x, y: leg.top + pair, ...label };
		for (let met = meets(box); met; met = meets(box)) {
			box.y = met.y + met.height + pair;
			if (box.y + label.height + pair + ARROW > leg.bottom) return undefined;
		}
		return box;
	};
	for (const edge of forward) {
		const route = routes.get(edge.id);
		const label = labels.get(edge.id);
		if (!route || !label) continue;
		const others = [...routes]
			.filter(([id]) => id !== edge.id)
			.flatMap(([, other]) => verticalLegs(other.points));
		const legs = verticalLegs(route.points);
		const own = legs.flatMap((leg) => alone(leg, others));
		const pool = own.length > 0 ? own : legs;
		const space = label.height + 2 * pair + ARROW;
		const fits = pool.filter((each) => length(each) >= space);
		const leg =
			fits[0] ??
			pool.reduce<Leg | undefined>(
				(best, each) => (!best || length(each) > length(best) ? each : best),
				undefined,
			);
		if (!leg) continue;
		let chip: Box | undefined;
		for (const side of ["right", "left"] as const)
			for (const each of fits) chip ??= down(each, label, side);
		if (!chip) {
			chip = { x: leg.x + pair, y: leg.top + pair, ...label };
			for (let met = meetsChip(chip); met; met = meetsChip(chip))
				chip.x = met.x + met.width + pair;
		}
		route.label = chip;
		chips.push(chip);
	}

	const parts: Box[] = [...boxes.values(), ...frames.values()];
	for (const route of routes.values()) {
		for (const { x, y } of route.points)
			parts.push({ x, y, width: 0, height: 0 });
		if (route.label) parts.push(route.label);
	}
	return { routes, frames, bounds: union(parts) };
}

export function union(boxes: readonly Box[]): Box {
	if (boxes.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
	const left = Math.min(...boxes.map((box) => box.x));
	const top = Math.min(...boxes.map((box) => box.y));
	const right = Math.max(...boxes.map((box) => box.x + box.width));
	const bottom = Math.max(...boxes.map((box) => box.y + box.height));
	return { x: left, y: top, width: right - left, height: bottom - top };
}

const fixed = (value: number): number => Math.round(value * 100) / 100;

export function crisp(points: readonly CanvasPoint[]): CanvasPoint[] {
	return points.map(({ x, y }) => ({
		x: Math.floor(x) + PIXEL_CENTRE,
		y: Math.floor(y) + PIXEL_CENTRE,
	}));
}

export function roundedPath(
	points: readonly CanvasPoint[],
	radius: number,
): string {
	const [first, ...rest] = points;
	if (!first) return "";
	let d = `M${fixed(first.x)} ${fixed(first.y)}`;
	rest.forEach((point, index) => {
		const before = points[index];
		const after = rest[index + 1];
		const into = before
			? Math.hypot(point.x - before.x, point.y - before.y)
			: 0;
		const out = after ? Math.hypot(after.x - point.x, after.y - point.y) : 0;
		if (!before || !after || into === 0 || out === 0) {
			d += `L${fixed(point.x)} ${fixed(point.y)}`;
			return;
		}
		const r = Math.min(radius, into / 2, out / 2);
		const near = {
			x: point.x - ((point.x - before.x) / into) * r,
			y: point.y - ((point.y - before.y) / into) * r,
		};
		const far = {
			x: point.x + ((after.x - point.x) / out) * r,
			y: point.y + ((after.y - point.y) / out) * r,
		};
		d += `L${fixed(near.x)} ${fixed(near.y)}Q${fixed(point.x)} ${fixed(point.y)} ${fixed(far.x)} ${fixed(far.y)}`;
	});
	return d;
}
