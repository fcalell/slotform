import { cva } from "class-variance-authority";
import type { IconName } from "../icon-name.ts";
import type { Drop, Route } from "./descriptors.ts";
import type { RosterEntry } from "./shared.ts";
import {
	ANSWER,
	BAR_HEIGHT,
	CAPTION_LABEL,
	EDGE_SPACE,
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
	/** The place's glyph, beside its label. */
	icon: IconName;
	/** A number drawn after the label, such as the items waiting there; 0 draws nothing. */
	count?: number;
	/** Stands in the sidebar's foot, under the groups, instead of in its list. */
	end?: boolean;
	/** Makes the place a drop: a drag of a kind it accepts, released on it, runs its `onDrop`. */
	drop?: Drop<Q>;
	/** The places nested under this one, which open and fold under it. */
	children?: readonly PlaceSpec<Q>[];
}

const CURRENT_BAR = "border-s-3 border-accent rounded-s-none";
const CURRENT_SPACE = `border-s-3 ${EDGE_SPACE}`;

const PLACE_ROW = matrix({
	base: `gap-gap min-h-control px-pad rounded-row ${ANSWER}`,
	variants: {
		state: {
			rest: CURRENT_SPACE,
			hover: `bg-wash-hover ${CURRENT_SPACE}`,
			active: `bg-wash-press ${CURRENT_SPACE}`,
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

export const SHELL_SIDEBAR = "dark w-sidebar bg-old-surface";
export const SHELL_INSET = "px-gap pb-gap";
export const SHELL_COLUMN = "bg-canvas";
export const SHELL_COLUMN_BESIDE = "border-s border-edge";
export const SHELL_BANNER = "p-page";
export const SHELL_PAGE_FLOOR = "min-h-[calc(6*var(--spacing-row))]";
export const SHELL_COLUMN_FOOT = "bg-old-surface border-t border-edge";
export const SHELL_COLUMN_FOOT_INSET = "px-page py-gap";
export const SWITCHER_REGION = `py-gap ${BAR_HEIGHT}`;
export const SHELL_LOCKUP = "size-icon object-contain";
export const SHELL_PLACES = "grow min-h-0 overflow-y-auto gap-stack";
export const SHELL_FOOT = "shrink-0 pt-stack";
export const SHELL_GROUP_LABEL = `px-pad pb-gap ${CAPTION_LABEL}`;
export const SHELL_GROUP_NAMES = "px-pad pb-gap";
export const SHELL_GROUP_NAME = `rounded-row hover:text-ink-body hover:underline aria-[current]:text-ink-body ${ANSWER}`;
export const PLACE_NEST =
	"shrink-0 self-stretch w-[calc(var(--level)*var(--spacing-stack)-var(--spacing-gap))] bg-[image:repeating-linear-gradient(to_right,transparent_0,transparent_calc(var(--spacing-icon)/2-var(--spacing-hairline)),var(--color-edge)_calc(var(--spacing-icon)/2-var(--spacing-hairline)),var(--color-edge)_calc(var(--spacing-icon)/2),transparent_calc(var(--spacing-icon)/2),transparent_var(--spacing-stack))]";
export const SHELL_LAYER = "dark bg-old-surface pt-safe pb-safe";
const PEEK_LAYER = "z-(--layer-sidebar)";
export const SHELL_PEEK_EDGE = `fixed inset-y-0 start-0 w-gap ${PEEK_LAYER}`;
export const SHELL_PEEK_LAYER = PEEK_LAYER;
export const SHELL_PEEK =
	"h-(--anchor-height) border-e border-edge shadow-float transition-[translate] duration-base ease-out data-starting-style:-translate-x-full data-ending-style:-translate-x-full data-ending-style:ease-in motion-reduce:transition-none";
export const SHELL_DRAWER =
	"fixed inset-y-0 start-0 max-w-full [transform:translateX(var(--drawer-swipe-movement-x))] transition-transform duration-base ease-out data-swiping:select-none data-starting-style:-translate-x-full data-ending-style:-translate-x-full data-ending-style:ease-in";
export const TOASTS = "p-page gap-gap";
export const DROP_LINE =
	"h-[calc(2*var(--spacing-hairline))] rounded-full bg-accent";
