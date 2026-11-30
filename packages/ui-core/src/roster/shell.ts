import { cva } from "class-variance-authority";
import type { IconName } from "../icon-name.ts";
import type { Drop, OptionPick, Route } from "./descriptors.ts";
import type { RosterEntry } from "./shared.ts";
import {
	ANSWER,
	BAR_HEIGHT,
	CAPTION_LABEL,
	matrix,
	NAME_GROUND,
	PRESS,
} from "./shared.ts";

export const shellEntry: RosterEntry = {
	states: [...PRESS, "selected"],
};

export interface PlaceSpec<Q = unknown> {
	/** Where the place goes; the place is selected while the route is its own or one of its children's. */
	route: Route;
	/** The place's name (a word; truncates). */
	label: string;
	/** The place's glyph, beside its label and its entry on the rail. */
	icon: IconName;
	/** A number drawn after the label, such as the items waiting there. */
	count?: number;
	/** The `label` of the group this place stands under, which the Shell's `groups` lists; absent, the plain places. */
	group?: string;
	/** Stands in the sidebar's foot, under the groups, instead of in its list. */
	end?: boolean;
	/** Makes the place a drop: a drag of a kind it accepts, released on it, runs its `onDrop`. */
	drop?: Drop<Q>;
	/** The places nested under this one, which open and fold under it. */
	children?: readonly PlaceSpec<Q>[];
}

export interface GroupSpec {
	/** The group's name (a word; truncates), as the places' `group` names it. */
	label: string;
	/** The group's entry on the rail. */
	icon: IconName;
	/** Makes the group a scope: its pick stands as a row before the group's places. */
	switcher?: OptionPick;
}

const CURRENT_BAR = "border-s-3 border-accent rounded-s-none";
const CURRENT_SPACE = "border-s-3 border-transparent";

const PLACE_ROW = matrix({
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
export const placeRow = cva(PLACE_ROW.base, PLACE_ROW);

const PLACE_ROW_GLYPH = matrix({
	base: ANSWER,
	variants: {
		state: { rest: "text-ink-meta", selected: "text-ink-body" },
	},
	defaultVariants: { state: "rest" },
});
export const placeRowGlyph = cva(PLACE_ROW_GLYPH.base, PLACE_ROW_GLYPH);

export const DRAG_GHOST = `${NAME_GROUND} max-w-measure-short truncate`;

export const SHELL_SIDEBAR = "dark w-sidebar bg-surface";
export const SHELL_INSET = "px-gap pb-gap";
export const SHELL_COLUMN = "bg-canvas";
export const SHELL_BANNER = "p-page";
export const SWITCHER_REGION = `py-gap ${BAR_HEIGHT}`;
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
export const SHELL_GROUP_LABEL = `px-pad pb-gap ${CAPTION_LABEL}`;
export const PLACE_NEST =
	"shrink-0 self-stretch w-[calc(var(--level)*var(--spacing-stack)-var(--spacing-gap))] bg-[image:repeating-linear-gradient(to_right,transparent_0,transparent_calc(var(--spacing-icon)/2-var(--spacing-hairline)),var(--color-edge)_calc(var(--spacing-icon)/2-var(--spacing-hairline)),var(--color-edge)_calc(var(--spacing-icon)/2),transparent_calc(var(--spacing-icon)/2),transparent_var(--spacing-stack))]";
export const SHELL_LAYER = "dark bg-surface pt-safe pb-safe";
export const TOASTS = "p-page gap-gap";
export const DROP_LINE =
	"h-[calc(2*var(--spacing-hairline))] rounded-full bg-accent";
