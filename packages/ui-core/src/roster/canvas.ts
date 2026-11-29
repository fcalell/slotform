import type { IconName } from "../icon-name.ts";
import type { Route, StatusMark } from "./descriptors.ts";
import type { RosterEntry } from "./shared.ts";
import { ANSWER, build, matrix } from "./shared.ts";

export const canvasEntry: RosterEntry = {
	props: [
		"label",
		"nodes",
		"edges",
		"groups",
		"selected",
		"onSelect",
		"path",
		"onMove",
		"onConnect",
		"act",
	],
	platforms: ["web"],
	draws: [
		"PAINT.kind.box",
		"PAINT.kind.glyphs",
		"SCRAMBLE",
		"CANVAS_GROUND",
		"CANVAS_NODE",
		"CANVAS_NODE_TEXT",
		"CANVAS_NODE_GLYPH",
		"CANVAS_NODE_MARK",
		"CANVAS_NODE_INK",
		"CANVAS_NODE_NAME",
		"CANVAS_PORT",
		"CANVAS_PORT_HIT",
		"CANVAS_GROUP",
		"CANVAS_GROUP_HEAD",
		"CANVAS_ZOOM",
		"LIFT",
		"PATH_TONE",
		"FLOW_IN",
		"BLOCK_IN",
		"ICON.fit.meta",
		"ICON.fit.body",
		"ICON_BUTTON.fit.body",
		"BUTTON.act.quiet",
		"BUTTON.fit.body",
		"BUTTON_LABEL.act.quiet",
		"COUNT",
		"COUNT_LABEL",
		"CHIP.family.neutral",
		"CHIP.trailing.none",
		"CHIP_LABEL.family.neutral",
		"STATUS",
		"STATUS_DOT",
		"STATUS_SPINNER",
		"STATUS_LABEL",
		"SPINNER",
		"SPINNER_TRACK",
		"SPINNER_ARC",
	],
	states: ["rest", "selected", "loading", "empty", "error"],
	motion: ["answer", "give", "block", "flow", "wait", "follow"],
	owns: {
		roles: ["body", "meta", "caption"],
		colors: [
			"skeleton",
			"canvas",
			"group",
			"surface",
			"edge",
			"edge-strong",
			"edge-error",
			"selected-outline",
			"edge-hover",
			"grid",
			"ring",
			"ink-body",
			"ink-meta",
			"ink-disabled",
			"fill-neutral",
			"accent-ink",
			"accent-soft",
			"accent-edge",
			"warn-soft",
			"ok",
			"warn",
			"chip-amber",
			"danger",
			"chip-",
		],
		radii: ["card", "control", "full", "chip"],
		spacing: ["gap", "pad", "section", "page"],
		sizes: [
			"icon-meta",
			"node",
			"target",
			"control",
			"dot",
			"icon",
			"measure-short",
			"measure",
		],
		elevation: ["float"],
	},
};

export interface CanvasPoint {
	x: number;
	y: number;
}

export type CanvasRole =
	| "start"
	| "step"
	| "decision"
	| "wait"
	| "call"
	| "end";

export interface CanvasNode {
	id: string;
	icon: IconName;
	role?: CanvasRole;
	href?: Route;
	overline?: string;
	title: string;
	line?: string;
	number?: number;
	count?: number;
	status?: StatusMark;
	warning?: string;
	off?: boolean;
	position?: CanvasPoint;
}

export interface CanvasEdge {
	id: string;
	from: string;
	to: string;
	label?: string;
	handoff?: boolean;
}

export interface CanvasGroup {
	id: string;
	head: string;
	holds: readonly string[];
}

export interface CanvasPath {
	nodes: readonly string[];
	edges: readonly string[];
	at?: string;
}

export const LIFT =
	"data-lifted:scale-(--scale-lift) after:absolute after:inset-0 after:rounded-card after:shadow-float after:opacity-0 after:pointer-events-none after:transition-opacity after:duration-fast after:ease-out data-lifted:after:opacity-100";
export const PATH_TONE = "transition-colors duration-base ease-out";

const NODE_GROUND = {
	plain: "bg-group",
	strong: "bg-group",
	accent: "bg-accent-soft",
	attention: "bg-warn-soft",
	muted: "bg-canvas",
	off: "bg-group",
	dimmed: "bg-canvas",
};

const NODE_EDGES = [
	{ state: "rest", tone: "plain", class: "border-edge" },
	{ state: "rest", tone: "strong", class: "border-edge-strong" },
	{ state: "rest", tone: "accent", class: "border-accent-edge" },
	{ state: "rest", tone: "attention", class: "border-warn" },
	{ state: "rest", tone: "muted", class: "border-edge" },
	{ state: "rest", tone: "off", class: "border-edge" },
	{ state: "rest", tone: "dimmed", class: "border-edge" },
] as const;

const NODE_STATE = {
	rest: "",
	selected: "border-selected-outline",
	warning: "border-edge-error",
};

const CALL_EDGE = "outline-1 outline-offset-2 outline-edge";

const ROLE_SHAPE = {
	step: "card",
	start: "pill",
	decision: "card",
	wait: "card",
	call: "card",
	end: "pill",
} as const satisfies Record<CanvasRole, "card" | "pill">;
const ROLES = Object.keys(ROLE_SHAPE) as CanvasRole[];
const byRole = (classOf: (role: CanvasRole) => string) =>
	Object.fromEntries(ROLES.map((role) => [role, classOf(role)])) as Record<
		CanvasRole,
		string
	>;
const RADIUS = { card: "rounded-card", pill: "rounded-full" };
const roleEdge = (role: CanvasRole) =>
	role === "call" ? `${RADIUS.card} ${CALL_EDGE}` : RADIUS[ROLE_SHAPE[role]];

export const CANVAS_NODE = matrix({
	base: `w-node min-h-control gap-gap px-pad py-gap border ${ANSWER} ${LIFT}`,
	variants: {
		state: NODE_STATE,
		role: byRole(roleEdge),
		tone: NODE_GROUND,
	},
	compoundVariants: [...NODE_EDGES],
	defaultVariants: { state: "rest", role: "step", tone: "plain" },
});

export const CANVAS_NODE_INK = matrix({
	base: "",
	variants: {
		tone: {
			plain: "text-ink-body",
			strong: "text-ink-body",
			accent: "text-accent-ink",
			attention: "text-warn",
			muted: "text-ink-meta",
			off: "text-ink-meta",
			dimmed: "text-ink-mark",
		},
	},
	defaultVariants: { tone: "plain" },
});

export const CANVAS_NODE_TEXT = matrix({
	base: PATH_TONE,
	variants: {
		part: {
			overline: "text-caption leading-caption tracking-caption font-normal",
			title: "text-body leading-body font-medium",
			line: "text-meta leading-meta font-normal",
		},
		tone: {
			rest: "",
			off: "text-ink-meta",
			dimmed: "text-ink-meta",
		},
	},
	compoundVariants: [
		{ part: "overline", tone: "rest", class: "text-ink-meta" },
		{ part: "line", tone: "rest", class: "text-ink-meta" },
		{ part: "title", tone: "rest", class: "text-ink-body" },
		{ part: "title", tone: "dimmed", class: "font-normal" },
	],
	defaultVariants: { part: "line", tone: "rest" },
});

export const CANVAS_NODE_GLYPH = matrix({
	base: `absolute -z-10 border ${PATH_TONE}`,
	variants: {
		state: NODE_STATE,
		role: byRole((role) =>
			role === "decision"
				? "inset-gap rotate-45 rounded-chip"
				: `inset-0 ${roleEdge(role)}`,
		),
		tone: NODE_GROUND,
	},
	compoundVariants: [...NODE_EDGES],
	defaultVariants: { state: "rest", role: "step", tone: "plain" },
});

const flush = (role: CanvasRole) => ROLE_SHAPE[role] === "card";
export const CANVAS_NODE_MARK = matrix({
	base: "absolute flex",
	variants: {
		role: byRole((role) => (flush(role) ? "end-0" : "end-gap")),
		place: { status: "", warning: "" },
	},
	compoundVariants: ROLES.flatMap((role) => [
		{
			role,
			place: "status" as const,
			class: flush(role) ? "top-0" : "top-gap",
		},
		{
			role,
			place: "warning" as const,
			class: flush(role) ? "bottom-0" : "bottom-gap",
		},
	]),
	defaultVariants: { role: "step", place: "status" },
});

export const CANVAS_NODE_NAME = matrix({
	base: `max-w-measure-short truncate whitespace-nowrap px-gap bg-canvas text-meta leading-meta font-medium ${PATH_TONE}`,
	variants: {
		tone: {
			rest: "text-ink-body",
			off: "text-ink-meta",
			dimmed: "text-ink-meta",
		},
	},
	defaultVariants: { tone: "rest" },
});

export const CANVAS_GROUP = matrix({
	base: "rounded-card border border-dashed",
	variants: {
		state: {
			rest: "border-edge-strong",
			selected:
				"border-transparent outline-2 -outline-offset-2 outline-dashed outline-selected-outline",
		},
	},
	defaultVariants: { state: "rest" },
});

export const canvasGroup = build(CANVAS_GROUP);
export const canvasNode = build(CANVAS_NODE);
export const canvasNodeText = build(CANVAS_NODE_TEXT);
export const canvasNodeGlyph = build(CANVAS_NODE_GLYPH);
export const canvasNodeMark = build(CANVAS_NODE_MARK);
export const canvasNodeInk = build(CANVAS_NODE_INK);
export const canvasNodeName = build(CANVAS_NODE_NAME);

export const CANVAS_GROUND = "bg-canvas";
export const CANVAS_PORT = `size-[calc(2*var(--spacing-badge))] rounded-full border border-edge-strong bg-surface ${ANSWER}`;
export const CANVAS_PORT_HIT = "size-target";
export const CANVAS_GROUP_HEAD =
	"gap-gap px-pad py-gap min-h-target rounded-t-card border border-transparent bg-group text-meta leading-meta font-normal text-ink-meta";
export const CANVAS_ZOOM = "rounded-control border border-edge bg-surface";
