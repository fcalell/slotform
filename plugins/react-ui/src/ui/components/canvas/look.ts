import type {
	CanvasEdge,
	CanvasNode,
	CanvasPath,
	CanvasRole,
} from "@slotform/ui-core/descriptors";

type Surface =
	| "plain"
	| "strong"
	| "accent"
	| "attention"
	| "muted"
	| "off"
	| "dimmed";

export const HOVERED = "hover:border-edge-hover";
export const FOCUSED =
	"in-data-[modality=keyboard]:focus-visible:outline-2 focus-visible:outline-ring";

const ROLE_SURFACE: Record<CanvasRole, Surface> = {
	step: "plain",
	start: "accent",
	decision: "strong",
	wait: "attention",
	call: "plain",
	end: "muted",
};

export interface NodeLook {
	state: "rest" | "selected" | "warning";
	tone: "rest" | "off" | "dimmed";
	role: CanvasRole;
	surface: Surface;
	shows: "line" | "off" | "warning";
	status: boolean;
	warning: boolean;
}

function onPath(id: string, path: CanvasPath | undefined): boolean {
	return !path || path.nodes.includes(id) || id === path.at;
}

function warns(
	node: Pick<CanvasNode, "id" | "off" | "warning">,
	path: CanvasPath | undefined,
): boolean {
	return Boolean(node.warning) && !node.off && onPath(node.id, path);
}

function boxState(
	node: Pick<CanvasNode, "id" | "off" | "warning">,
	selected: string | undefined,
	path: CanvasPath | undefined,
): NodeLook["state"] {
	if (node.id === selected || node.id === path?.at) return "selected";
	return warns(node, path) ? "warning" : "rest";
}

function nodeTone(
	node: Pick<CanvasNode, "id" | "off" | "role">,
	path: CanvasPath | undefined,
): NodeLook["tone"] {
	if (!onPath(node.id, path)) return "dimmed";
	return node.off || node.role === "end" ? "off" : "rest";
}

function nodeSurface(
	node: Pick<CanvasNode, "id" | "off" | "role">,
	path: CanvasPath | undefined,
): Surface {
	if (!onPath(node.id, path)) return "dimmed";
	return node.off ? "off" : ROLE_SURFACE[node.role ?? "step"];
}

function lineShows(
	node: Pick<CanvasNode, "off" | "warning">,
): NodeLook["shows"] {
	if (node.off) return "off";
	return node.warning ? "warning" : "line";
}

export function nodeLook(
	node: Pick<CanvasNode, "id" | "off" | "warning" | "status" | "role">,
	selected: string | undefined,
	path?: CanvasPath,
): NodeLook {
	return {
		state: boxState(node, selected, path),
		tone: nodeTone(node, path),
		role: node.role ?? "step",
		surface: nodeSurface(node, path),
		shows: lineShows(node),
		status: Boolean(node.status) && onPath(node.id, path),
		warning: warns(node, path),
	};
}

export type EdgeTone = "rest" | "dimmed";

export function edgeLook(
	edge: Pick<CanvasEdge, "id" | "from" | "to">,
	nodes: ReadonlyMap<string, Pick<CanvasNode, "off">>,
	path: CanvasPath | undefined,
): EdgeTone {
	if (path && !path.edges.includes(edge.id)) return "dimmed";
	if (nodes.get(edge.from)?.off || nodes.get(edge.to)?.off) return "dimmed";
	return "rest";
}
