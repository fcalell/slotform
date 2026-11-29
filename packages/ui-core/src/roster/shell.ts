import type { IconName } from "../icon-name.ts";
import type { Drop, OptionPick, Route } from "./descriptors.ts";
import type { ContentTone, RosterEntry } from "./shared.ts";
import {
	ANSWER,
	build,
	GIVE,
	matrix,
	NAME_GROUND,
	PRESS,
	toneOf,
} from "./shared.ts";

export const shellEntry: RosterEntry = {
	props: ["places", "groups", "banner", "switcher", "foot", "children"],
	draws: [
		"SHELL_SIDEBAR",
		"SHELL_RAIL",
		"SHELL_CONTAINER",
		"SHELL_RAIL_REGION",
		"SHELL_SIDEBAR_REGION",
		"SHELL_RAIL_PANEL",
		"SHELL_COLUMN_AT",
		"SHELL_RAIL_ENTRY",
		"SHELL_RAIL_GLYPH",
		"SHELL_RAIL_MOTION",
		"SHELL_COLUMN_MOTION",
		"SHELL_PAGE_SLIDE",
		"SHELL_COLUMN_FLOAT",
		"SHELL_INSET",
		"SHELL_LAYER",
		"SHELL_LOCKUP",
		"SHELL_COLUMN",
		"SHELL_BANNER",
		"SWITCHER_REGION",
		"SWITCHER_ROOM",
		"SWITCHER",
		"SHELL_PLACES",
		"SHELL_GROUP_LABEL",
		"SHELL_FOOT",
		"PLACE_ROW",
		"PLACE_ROW_GLYPH",
		"PLACE_NEST",
		"DROP_ON",
		"DROP_LINE",
		"DRAG_GHOST",
		"SHELL_TAB_BAR",
		"PLACE_TAB",
		"PLACE_TAB_LABEL",
		"TOASTS",
		"TEXT.role.body",
		"TEXT_STRONG.role.body",
		"TEXT.role.meta",
		"ICON_BUTTON.fit.body",
		"CHEVRON",
		"ICON.fit.body",
		"ICON.fit.control",
		"COUNT",
		"COUNT_LABEL",
	],
	states: [...PRESS, "selected"],
	motion: ["answer", "give"],
	owns: {
		roles: ["body", "meta", "caption", "code"],
		colors: [
			"canvas",
			"surface",
			"edge",
			"ink-body",
			"ink-meta",
			"wash-hover",
			"wash-press",
			"wash-selected",
			"wash-selected-hover",
			"accent",
			"ink-mark",
			"ring",
			"raised",
			"edge-raised",
			"edge-strong",
			"toggle-",
		],
		radii: ["row", "control", "chip", "full"],
		spacing: ["gap", "badge", "pad", "stack", "page"],
		sizes: [
			"sidebar",
			"target",
			"line-body",
			"hairline",
			"icon",
			"icon-meta",
			"icon-control",
			"control",
			"figures",
			"popover",
			"measure-short",
		],
		elevation: ["float"],
	},
};

export interface PlaceSpec<Q = unknown> {
	route: Route;
	label: string;
	icon: IconName;
	count?: number;
	group?: string;
	end?: boolean;
	drop?: Drop<Q>;
	children?: readonly PlaceSpec<Q>[];
}

export interface GroupSpec {
	label: string;
	icon: IconName;
	switcher?: OptionPick;
}

const CURRENT_BAR = "border-s-3 border-accent rounded-s-none";
const CURRENT_SPACE = "border-s-3 border-transparent";

export const PLACE_ROW = matrix({
	base: `gap-gap min-h-control px-pad rounded-row ${CURRENT_SPACE} ${ANSWER}`,
	variants: {
		state: {
			rest: "",
			hover: "bg-wash-hover",
			active: "bg-wash-press",
			selected: `bg-ink-body/6 ${CURRENT_BAR}`,
			"selected-hover": `bg-ink-body/10 ${CURRENT_BAR}`,
		},
	},
	defaultVariants: { state: "rest" },
});

export const PLACE_ROW_GLYPH = matrix({
	base: ANSWER,
	variants: {
		state: { rest: "text-ink-meta", selected: "text-ink-body" },
	},
	defaultVariants: { state: "rest" },
});

const PLACE_TAB_INK = {
	idle: "text-ink-meta",
	selected: "text-ink-body",
} as const;

export const PLACE_TAB = matrix({
	base: `py-gap rounded-none border-t-3 ${ANSWER} ${GIVE}`,
	variants: {
		state: {
			idle: `border-transparent ${PLACE_TAB_INK.idle}`,
			selected: `border-accent ${PLACE_TAB_INK.selected}`,
		},
	},
	defaultVariants: { state: "idle" },
});

export const PLACE_TAB_LABEL = matrix({
	base: `text-caption leading-caption tracking-caption ${ANSWER}`,
	variants: {
		state: {
			idle: `font-normal ${PLACE_TAB_INK.idle}`,
			selected: `font-medium ${PLACE_TAB_INK.selected}`,
		},
	},
	defaultVariants: { state: "idle" },
});

export const placeRow = build(PLACE_ROW);
export const placeRowGlyph = build(PLACE_ROW_GLYPH);
export const placeTab = build(PLACE_TAB);
export const placeTabLabel = build(PLACE_TAB_LABEL);

export const DRAG_GHOST = `${NAME_GROUND} max-w-measure-short truncate`;

export const SHELL_SIDEBAR = "dark w-sidebar bg-surface";
export const SHELL_INSET = "px-gap pb-gap";
export const SHELL_COLUMN = "bg-canvas";
export const SHELL_BANNER = "p-page";
export const SWITCHER_REGION =
	"py-gap min-h-[calc(var(--spacing-control)+2*var(--spacing-gap))]";
export const SWITCHER_ROOM =
	"pt-[calc(var(--spacing-control)+2*var(--spacing-gap))]";
export const SHELL_LOCKUP = "size-icon object-contain";
export const SHELL_PLACES = "grow min-h-0 overflow-y-auto gap-stack";
export const SHELL_FOOT = "shrink-0 pt-stack";
export const SHELL_CONTAINER =
	"[--dir:1] rtl:[--dir:-1] [--rail-region:calc(var(--spacing-control)+2*var(--spacing-gap)+var(--spacing-hairline))] [--rail-open:calc(var(--container-measure-short)+2*var(--spacing-gap))] [--sidebar-travel:calc(var(--rail-open)+var(--container-sidebar)-var(--rail-region))]";
export const SHELL_RAIL_REGION = "w-(--rail-region)";
export const SHELL_SIDEBAR_REGION =
	"w-[calc(var(--rail-open)+var(--container-sidebar))]";
export const SHELL_RAIL =
	"dark bg-surface border-e border-edge w-(--rail-region) data-expanded:w-(--rail-open)";
export const SHELL_RAIL_PANEL =
	"absolute inset-y-0 start-0 z-(--layer-sidebar) flex pointer-events-none";
export const SHELL_COLUMN_AT = "absolute inset-y-0 start-(--rail-open)";
export const SHELL_RAIL_ENTRY =
	"h-control w-full justify-start gap-0 px-0 text-start overflow-hidden";
export const SHELL_RAIL_GLYPH =
	"flex size-control shrink-0 items-center justify-center";
export const SHELL_RAIL_MOTION =
	"[clip-path:inset(0_calc(max(0,var(--dir))*(100%-var(--rail-region)))_0_calc(max(0,-1*var(--dir))*(100%-var(--rail-region))))] data-expanded:[clip-path:inset(0)] data-expanded:border-e-transparent [transition:clip-path_var(--transition-duration-base)_var(--ease-out),width_0s_var(--transition-duration-base),border-color_0s_var(--transition-duration-base)] data-expanded:[transition:clip-path_var(--transition-duration-base)_var(--ease-out),width_0s,border-color_0s] motion-reduce:transition-none";
export const SHELL_COLUMN_MOTION =
	"invisible translate-x-[calc(var(--dir)*-1*var(--sidebar-travel))] [clip-path:inset(0_calc(max(0,-1*var(--dir))*(100%-var(--spacing-hairline)))_0_calc(max(0,var(--dir))*(100%-var(--spacing-hairline))))] transition-[translate,clip-path,visibility] duration-base ease-out data-expanded:visible data-expanded:translate-x-0 data-expanded:[clip-path:inset(0_calc(max(0,-1*var(--dir))*-1*var(--spacing-hairline))_0_calc(max(0,var(--dir))*-1*var(--spacing-hairline)))] data-expanded:pointer-events-auto before:absolute before:inset-y-0 before:start-0 before:w-hairline before:bg-edge before:translate-x-[calc(var(--dir)*var(--container-sidebar))] data-expanded:before:translate-x-0 before:transition-[translate] before:duration-base before:ease-out motion-reduce:transition-none motion-reduce:before:transition-none";
export const SHELL_COLUMN_FLOAT = "border-e border-edge";
export const SHELL_PAGE_SLIDE =
	"in-data-[slide=dock]:[--page-from:calc(var(--dir)*-1*var(--sidebar-travel))] in-data-[slide=fold]:[--page-from:calc(var(--dir)*var(--sidebar-travel))] in-data-slide:animate-[page-slide_var(--transition-duration-base)_var(--ease-out)]";
export const SHELL_GROUP_LABEL =
	"px-pad pb-gap text-caption leading-caption tracking-label font-medium uppercase text-ink-meta";
export const PLACE_NEST =
	"shrink-0 self-stretch w-[calc(var(--level)*var(--spacing-stack)-var(--spacing-gap))] bg-[image:repeating-linear-gradient(to_right,transparent_0,transparent_calc(var(--spacing-icon)/2-var(--spacing-hairline)),var(--color-edge)_calc(var(--spacing-icon)/2-var(--spacing-hairline)),var(--color-edge)_calc(var(--spacing-icon)/2),transparent_calc(var(--spacing-icon)/2),transparent_var(--spacing-stack))]";
export const SHELL_TAB_BAR =
	"dark px-gap bg-surface border-t border-edge overflow-hidden";
export const SHELL_LAYER = "dark bg-surface pt-safe pb-safe";

export const SWITCHER =
	"gap-gap px-[calc((var(--spacing-control)-var(--spacing-icon-control))/2)] min-h-target rounded-control";
export const TOASTS = "p-page gap-gap";

export type PlaceTabState = keyof (typeof PLACE_TAB)["variants"]["state"];

export function placeTabContentTone(state: PlaceTabState): ContentTone {
	return toneOf(PLACE_TAB_INK[state]);
}
