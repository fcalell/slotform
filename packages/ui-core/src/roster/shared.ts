import { cva } from "class-variance-authority";
import type { IconName } from "../icon-name.ts";
import { COLOR_NAMES, type ColorName } from "../tokens.ts";

const PLATFORMS = ["web", "native"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const STATES = [
	"rest",
	"hover",
	"focus",
	"active",
	"disabled",
	"loading",
	"pending",
	"error",
	"selected",
	"empty",
	"busy",
	"stale",
	"paused",
	"more",
	"streaming",
] as const;
export type State = (typeof STATES)[number];

export interface RosterEntry {
	states: readonly State[];
	platforms?: readonly Platform[];
}

type Axes = Record<string, Record<string, string>>;

export interface Matrix<T extends Axes> {
	base: string;
	variants: T;
	compoundVariants?: Array<{ [K in keyof T]?: keyof T[K] } & { class: string }>;
	defaultVariants?: { [K in keyof T]?: keyof T[K] };
}

export type ContentTone = ColorName;

export const PRESS = ["rest", "hover", "focus", "active"] as const;

export function matrix<T extends Axes>(config: Matrix<T>): Matrix<T> {
	return config;
}

export const ANSWER =
	"transition-[background-color,border-color,color,text-decoration-color,fill,stroke,opacity,scale] duration-fast ease-out active:duration-instant";
export const ROW_WASH = {
	rest: "",
	highlighted: "bg-wash-hover",
	pressed: "bg-wash-press",
	selected: "bg-wash-selected",
	"selected-hover": "bg-wash-selected-hover",
} as const;

export const GIVE = "active:scale-(--scale-press)";

export const FILL_X =
	"origin-left scale-x-(--fill) starting:scale-x-0 transition-[scale,background-color] [transition-duration:var(--transition-duration-slow),var(--transition-duration-base)] ease-in-out";

export const TRAVEL = "transition-[translate] duration-slow ease-in-out";

export const TEXT = matrix({
	base: "",
	variants: {
		role: {
			display:
				"text-display leading-display tracking-display font-medium text-ink-body tabular-nums",
			figure:
				"text-figure leading-figure font-medium text-ink-body tabular-nums",
			title:
				"text-old-title leading-old-title tracking-old-title font-medium text-ink-body",
			heading: "text-old-heading leading-old-heading font-medium text-ink-body",
			body: "text-old-body leading-old-body font-normal text-ink-body",
			meta: "text-meta leading-meta font-normal text-ink-meta",
			caption:
				"text-caption leading-caption tracking-caption font-normal text-ink-meta",
			code: "text-code leading-code font-normal text-ink-body font-mono",
		},
	},
	defaultVariants: { role: "body" },
});
export const text = cva(TEXT.base, TEXT);

export const BUTTON_LABEL = matrix({
	base: `text-old-body leading-old-body font-medium ${ANSWER}`,
	variants: {
		act: {
			primary: "text-on-act-accent",
			danger: "text-on-act-danger",
			secondary: "text-ink-body",
			destructive: "text-danger",
			quiet: "text-ink-meta",
		},
	},
	defaultVariants: { act: "primary" },
});
export const buttonLabel = cva(BUTTON_LABEL.base, BUTTON_LABEL);

export const NAME_GROUND =
	"w-max px-gap py-gap bg-raised border border-edge-raised rounded-control shadow-float text-meta leading-meta font-normal text-ink-body";

export const ROWS_HOST = "rows-host grid";
export const SUBGRID = "grid grid-cols-subgrid";

export const FIGURES = "tabular-nums";

export const CARD = "rounded-card border border-edge bg-old-surface";
export const CARD_PART = `p-pad ${CARD}`;

export const IMAGE_FAILED_INK = "text-ink-meta";
export const IMAGE_FAILED_GLYPH: IconName = "ImageOff";

export const WIDE_SPANS =
	"[&>[data-wide]]:col-span-full [&>:has([data-wide])]:col-span-full";
export const ROWS = `${ROWS_HOST} grid-cols-[fit-content(var(--container-measure-short))_minmax(0,1fr)] [.rows-host>&]:grid-cols-subgrid col-span-2 *:col-span-2 ${WIDE_SPANS} gap-x-0`;
export const CARD_ROWS = `${CARD} ${ROWS}`;
export const CARD_CLIPS = "card-clips overflow-hidden";
export const BAR_HEIGHT =
	"min-h-[calc(var(--spacing-control)+2*var(--spacing-gap))]";
export const CAPTION_LABEL =
	"text-caption leading-caption tracking-label font-medium uppercase text-ink-meta";
export const SCROLL_Y = "overflow-y-auto focus-ring-inside";

const COLOR_SET: ReadonlySet<string> = new Set(COLOR_NAMES);

export function toneOf(classSet: string): ContentTone {
	const tone = classSet
		.split(/\s+/)
		.map((name) => /^(?:text|bg|border)-(.+)$/.exec(name)?.[1])
		.find((name) => name !== undefined && COLOR_SET.has(name));
	return (tone ?? "ink-body") as ContentTone;
}

export const EDGE_SPACE = "border-transparent forced-colors:border-[Canvas]";

export const CHEVRON = "transition-transform duration-fast ease-in-out";

export const SWAP_IN =
	"animate-[swap-in_var(--transition-duration-fast)_var(--ease-out)_both]";

export const SWAP_OUT =
	"swap-gone animate-[swap-out_var(--transition-duration-fast)_var(--ease-out)_both]";

const PAINT = matrix({
	base: "forced-color-adjust-none bg-skeleton",
	variants: {
		kind: {
			glyphs: "text-transparent rounded-chip",
			box: "",
			control: "border-transparent",
		},
	},
});
export const paint = cva(PAINT.base, PAINT);

export const POPOVER_POSITIONER = "z-(--layer-popover)";

export const POPOVER =
	"gap-gap p-gap bg-raised border border-edge-raised rounded-popover shadow-float";

export const DROP_ON =
	"bg-wash-selected outline-2 -outline-offset-2 outline-ring";

export const YIELDS_FIRST = "shrink-10000000";

export const PRESS_WASH = "hover:bg-wash-hover active:bg-wash-press";
export const CHOSEN_PRESS_WASH =
	"hover:bg-wash-selected-hover active:bg-wash-press";

export const COVER_HIT = "absolute inset-0 focus-ring-inside";

export const CENTRED = "flex items-center min-w-0";

export const CENTRED_INLINE = "inline-flex items-center min-w-0 max-w-full";

export const EMPTY_LINE = "flex flex-col items-center text-center gap-gap";

export const EMPTY_PART = "p-pad";

export const EMPTY_SENTENCE = "text-ink-meta max-w-measure";

export const PULSE =
	"animate-[paint-in_var(--transition-duration-base)_var(--ease-out)_var(--wait-delay)_both,var(--pulse-name,pulse-fill)_var(--pulse)_var(--ease-in-out)_infinite]";

export const SCRAMBLE =
	"relative rounded-chip motion-safe:bg-transparent animate-[paint-in_var(--transition-duration-base)_var(--ease-out)_var(--wait-delay)_both]";

export const LAYER_POPOVER =
	"transition-[opacity,translate] duration-base ease-out data-starting-style:-translate-y-gap data-[side=top]:data-starting-style:translate-y-gap data-starting-style:opacity-0 data-ending-style:-translate-y-gap data-[side=top]:data-ending-style:translate-y-gap data-ending-style:opacity-0 data-ending-style:ease-in";

export const LAYER_CARD =
	"transition-[opacity,translate] duration-base ease-out data-starting-style:translate-y-gap data-starting-style:opacity-0 data-ending-style:translate-y-gap data-ending-style:opacity-0 data-ending-style:ease-in";

export const FLOW_IN =
	"animate-[paint-in_var(--transition-duration-fast)_var(--ease-out)_both]";

export const BLOCK_IN =
	"animate-[paint-in_var(--transition-duration-base)_var(--ease-out)_both]";
