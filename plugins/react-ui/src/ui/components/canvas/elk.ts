import { backEdges } from "@slotform/ui-core/canvas";
import type {
	CanvasEdge,
	CanvasGroup,
	CanvasNode,
	CanvasPoint,
} from "@slotform/ui-core/descriptors";
import type { ElkNode } from "elkjs/lib/elk-api.js";
import {
	ARROW,
	type Box,
	emptyGroups,
	groupTree,
	type Size,
} from "./geometry.ts";

export interface Gaps {
	node: number;
	layer: number;
	page: number;
}

export interface ElkInput {
	nodes: readonly Pick<CanvasNode, "id">[];
	edges: readonly Pick<CanvasEdge, "id" | "from" | "to">[];
	groups: readonly CanvasGroup[];
	order: readonly string[];
	sizes: ReadonlyMap<string, Size>;
	width: number;
	head: number;
	pad: number;
	left?: ReadonlyMap<string, number>;
	gaps: Gaps;
}

export function layerGap(floor: number, chip: number, pair: number): number {
	return Math.max(floor, pair + chip + 2 * pair + ARROW);
}

const sides = (top: number, left: number, rest: number) =>
	`[top=${top},left=${left},bottom=${rest},right=${rest}]`;

export function elkGraph(input: ElkInput): ElkNode {
	const { nodes, edges, groups, order, sizes, width, head, pad, left, gaps } =
		input;
	const empty = emptyGroups(groups, new Set(nodes.map((node) => node.id)));
	const ids = new Set([...nodes.map((node) => node.id), ...empty]);
	const rank = new Map(order.map((id, index) => [id, index]));
	const tree = groupTree(groups, ids);

	const firsts = new Map<string, number>();
	const first = (id: string): number => {
		const known = firsts.get(id);
		if (known !== undefined) return known;
		const at = Math.min(
			...(tree.nodes.get(id) ?? []).map((node) => rank.get(node) ?? Infinity),
			...(tree.groups.get(id) ?? []).map(first),
		);
		firsts.set(id, at);
		return at;
	};

	const leaf = (id: string): ElkNode => ({
		id: `n:${id}`,
		width,
		height: empty.includes(id) ? head + 2 * pad : (sizes.get(id)?.height ?? 0),
	});
	const frame = (id: string): ElkNode => {
		const members = [
			...(tree.nodes.get(id) ?? []).map((node) => ({
				at: rank.get(node) ?? Infinity,
				elk: leaf(node),
			})),
			...(tree.groups.get(id) ?? []).map((group) => ({
				at: first(group),
				elk: frame(group),
			})),
		].filter((member) => member.at !== Infinity);
		return {
			id: `g:${id}`,
			layoutOptions: {
				"elk.padding": sides(head + pad, left?.get(id) ?? pad, pad),
				"elk.spacing.nodeNode": String(gaps.node),
				"elk.layered.spacing.nodeNodeBetweenLayers": String(gaps.layer),
			},
			children: members.sort((a, b) => a.at - b.at).map(({ elk }) => elk),
		};
	};

	const held = new Set([...tree.nodes.values()].flat());
	const top = [
		...order
			.filter((id) => ids.has(id) && !held.has(id))
			.map((id) => ({ at: rank.get(id) ?? Infinity, elk: leaf(id) })),
		...tree.roots
			.filter((id) => first(id) !== Infinity)
			.map((id) => ({ at: first(id), elk: frame(id) })),
	];

	const back = new Set(backEdges(order, edges));
	return {
		id: "root",
		layoutOptions: {
			"elk.algorithm": "layered",
			"elk.direction": "DOWN",
			"elk.hierarchyHandling": "INCLUDE_CHILDREN",
			"elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES",
			"elk.layered.nodePlacement.strategy": "BRANDES_KOEPF",
			"elk.layered.nodePlacement.bk.fixedAlignment": "BALANCED",
			"elk.json.shapeCoords": "ROOT",
			"elk.spacing.nodeNode": String(gaps.node),
			"elk.layered.spacing.nodeNodeBetweenLayers": String(gaps.layer),
			"elk.padding": sides(gaps.page, gaps.page, gaps.page),
		},
		children: top.sort((a, b) => a.at - b.at).map(({ elk }) => elk),
		edges: edges
			.filter(
				(edge) => !back.has(edge.id) && ids.has(edge.from) && ids.has(edge.to),
			)
			.map((edge) => ({
				id: `e:${edge.id}`,
				sources: [`n:${edge.from}`],
				targets: [`n:${edge.to}`],
			})),
	};
}

export function fromElk(output: ElkNode): Map<string, CanvasPoint> {
	const out = new Map<string, CanvasPoint>();
	const walk = (node: ElkNode) => {
		if (node.id.startsWith("n:"))
			out.set(node.id.slice(2), {
				x: Math.round(node.x ?? 0),
				y: Math.round(node.y ?? 0),
			});
		for (const child of node.children ?? []) walk(child);
	};
	walk(output);
	return out;
}

export function wrapParts(
	output: ElkNode,
	positions: ReadonlyMap<string, CanvasPoint>,
	edges: readonly Pick<CanvasEdge, "from" | "to">[],
	space: number,
	gaps: { across: number; down: number },
): ReadonlyMap<string, CanvasPoint> {
	const tops = output.children ?? [];
	if (tops.length < 2) return positions;
	const partOf = new Map<string, number>();
	tops.forEach((top, index) => {
		const walk = (node: ElkNode) => {
			if (node.id.startsWith("n:")) partOf.set(node.id.slice(2), index);
			for (const child of node.children ?? []) walk(child);
		};
		walk(top);
	});
	const root = tops.map((_, index) => index);
	const find = (index: number): number => {
		let at = index;
		while (root[at] !== at) at = root[at] ?? at;
		return at;
	};
	for (const edge of edges) {
		const from = partOf.get(edge.from);
		const to = partOf.get(edge.to);
		if (from !== undefined && to !== undefined) root[find(from)] = find(to);
	}
	const joined = new Map<number, Box>();
	tops.forEach((top, index) => {
		const box = {
			x: top.x ?? 0,
			y: top.y ?? 0,
			width: top.width ?? 0,
			height: top.height ?? 0,
		};
		const key = find(index);
		const last = joined.get(key);
		if (!last) {
			joined.set(key, box);
			return;
		}
		const x = Math.min(last.x, box.x);
		const y = Math.min(last.y, box.y);
		joined.set(key, {
			x,
			y,
			width: Math.max(last.x + last.width, box.x + box.width) - x,
			height: Math.max(last.y + last.height, box.y + box.height) - y,
		});
	});
	if (joined.size < 2) return positions;
	const parts = [...joined].sort(([, a], [, b]) => a.x - b.x || a.y - b.y);
	const left = Math.min(...parts.map(([, box]) => box.x));
	const right = Math.max(...parts.map(([, box]) => box.x + box.width));
	if (right - left <= space) return positions;
	const top = Math.min(...parts.map(([, box]) => box.y));
	const shift = new Map<number, CanvasPoint>();
	let x = left;
	let y = top;
	let tall = 0;
	for (const [key, box] of parts) {
		if (x > left && x + box.width > left + space) {
			x = left;
			y += tall + gaps.down;
			tall = 0;
		}
		shift.set(key, { x: x - box.x, y: y - box.y });
		x += box.width + gaps.across;
		tall = Math.max(tall, box.height);
	}
	const out = new Map<string, CanvasPoint>();
	for (const [id, at] of positions) {
		const part = partOf.get(id);
		const by = part === undefined ? undefined : shift.get(find(part));
		out.set(
			id,
			by ? { x: Math.round(at.x + by.x), y: Math.round(at.y + by.y) } : at,
		);
	}
	return out;
}

export function graphKey(input: ElkInput): string {
	return JSON.stringify(elkGraph(input));
}
