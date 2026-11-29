import type { CanvasEdge, CanvasNode, IconName } from "./descriptors.ts";

export const HANDOFF_GLYPH: IconName = "ArrowRightLeft";

function link(
	ids: readonly string[],
	edges: readonly { from: string; to: string }[],
) {
	const known = new Set(ids);
	const out = new Map<string, number[]>(ids.map((id) => [id, []]));
	const inDegree = new Map<string, number>(ids.map((id) => [id, 0]));
	edges.forEach((edge, index) => {
		if (!known.has(edge.from) || !known.has(edge.to)) return;
		out.get(edge.from)?.push(index);
		inDegree.set(edge.to, (inDegree.get(edge.to) ?? 0) + 1);
	});
	return { out, inDegree };
}

function cycleCuts(
	ids: readonly string[],
	edges: readonly { from: string; to: string }[],
): Set<number> {
	const { out, inDegree } = link(ids, edges);
	const state = new Map<string, "stacked" | "done">();
	const cuts = new Set<number>();
	const walk = (id: string) => {
		state.set(id, "stacked");
		for (const index of out.get(id) ?? []) {
			const target = edges[index]?.to;
			if (target === undefined) continue;
			const seen = state.get(target);
			if (seen === "stacked") cuts.add(index);
			else if (seen === undefined) walk(target);
		}
		state.set(id, "done");
	};
	for (const id of ids) {
		if (inDegree.get(id) === 0 && !state.has(id)) walk(id);
	}
	for (const id of ids) {
		if (!state.has(id)) walk(id);
	}
	return cuts;
}

export function pathOrder(
	nodes: readonly Pick<CanvasNode, "id">[],
	edges: readonly Pick<CanvasEdge, "from" | "to">[],
): string[] {
	const ids = nodes.map((node) => node.id);
	const cuts = cycleCuts(ids, edges);
	const kept = edges.filter((_, index) => !cuts.has(index));
	const { out, inDegree } = link(ids, kept);
	const waiting = new Map(inDegree);
	const order: string[] = [];
	const place = (id: string) => {
		order.push(id);
		for (const index of out.get(id) ?? []) {
			const target = kept[index]?.to;
			if (target === undefined) continue;
			const left = (waiting.get(target) ?? 0) - 1;
			waiting.set(target, left);
			if (left === 0) place(target);
		}
	};
	for (const id of ids) {
		if (inDegree.get(id) === 0) place(id);
	}
	return order;
}

export function backEdges(
	order: readonly string[],
	edges: readonly Pick<CanvasEdge, "id" | "from" | "to">[],
): string[] {
	const at = new Map(order.map((id, index) => [id, index]));
	return edges
		.filter((edge) => {
			const from = at.get(edge.from);
			const to = at.get(edge.to);
			return from !== undefined && to !== undefined && to <= from;
		})
		.map((edge) => edge.id);
}
