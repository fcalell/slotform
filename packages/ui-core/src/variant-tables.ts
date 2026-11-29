import { ANSWER, FILL_X, matrix, ROW_WASH } from "./roster/shared.ts";
import type { AvatarStep, ChipFamily } from "./tokens.ts";

export const CHECK_MARK =
	"transition-[scale,opacity] duration-fast ease-out data-starting-style:scale-60 data-starting-style:opacity-0 data-ending-style:scale-60 data-ending-style:opacity-0 data-ending-style:duration-instant";

export const CHEVRON = "transition-transform duration-fast ease-in-out";

export const SWAP_IN =
	"animate-[swap-in_var(--transition-duration-fast)_var(--ease-out)_both]";
export const SWAP_OUT =
	"swap-gone animate-[swap-out_var(--transition-duration-fast)_var(--ease-out)_both]";

export const TEXT_STRONG = matrix({
	base: "",
	variants: {
		role: {
			display: "",
			figure: "",
			title: "",
			heading: "",
			body: "font-medium",
			meta: "font-medium",
			caption: "font-medium",
			code: "font-medium",
		},
	},
});

export const ICON = matrix({
	base: "",
	variants: {
		fit: {
			meta: "size-icon-meta",
			body: "size-icon",
			control: "size-icon-control",
		},
	},
	defaultVariants: { fit: "body" },
});

export const LINK = matrix({
	base: `font-medium text-accent-ink ${ANSWER}`,
	variants: {
		fit: {
			inline: "underline",
			standalone: "no-underline",
		},
	},
	defaultVariants: { fit: "inline" },
});

export const AVATAR = matrix({
	base: "rounded-full size-[calc(var(--spacing-line-body)+var(--spacing-badge))]",
	variants: {
		step: {
			"1": "bg-avatar-1",
			"2": "bg-avatar-2",
			"3": "bg-avatar-3",
			"4": "bg-avatar-4",
			"5": "bg-avatar-5",
			"6": "bg-avatar-6",
			"7": "bg-avatar-7",
			"8": "bg-avatar-8",
		} satisfies Record<`${AvatarStep}`, string>,
	},
});

export const AVATAR_LABEL = matrix({
	base: "text-caption leading-caption tracking-caption font-medium",
	variants: {
		step: {
			"1": "text-avatar-1-ink",
			"2": "text-avatar-2-ink",
			"3": "text-avatar-3-ink",
			"4": "text-avatar-4-ink",
			"5": "text-avatar-5-ink",
			"6": "text-avatar-6-ink",
			"7": "text-avatar-7-ink",
			"8": "text-avatar-8-ink",
		} satisfies Record<`${AvatarStep}`, string>,
	},
});

export const STATUS_DOT = matrix({
	base: "size-dot rounded-full",
	variants: {
		tone: {
			active: "bg-accent-ink",
			waiting: "bg-ink-meta",
			done: "bg-ok",
			attention: "bg-chip-amber",
			failed: "bg-danger",
			idle: "border border-ink-meta",
		},
	},
});

export const STATE_CHIP = matrix({
	base: "rounded-chip px-pad border",
	variants: {
		tone: {
			active: "bg-accent-soft text-accent-ink border-accent-edge",
			waiting: "bg-neutral-soft text-ink-meta border-transparent",
			running: "bg-accent-soft text-accent-ink border-accent-edge",
			done: "bg-ok-soft text-ok border-ok-edge",
			attention: "bg-warn-soft text-warn border-warn-edge",
			failed: "bg-danger-soft text-danger border-danger-edge",
			idle: "bg-neutral-soft text-ink-meta border-transparent",
		},
	},
});

export const CHANGE_MARK = matrix({
	base: "size-icon",
	variants: {
		kind: {
			added: "text-ok",
			changed: "text-warn",
			removed: "text-danger",
			unchanged: "text-ink-meta",
			stale: "text-warn",
		},
	},
});

export const CHIP = matrix({
	base: "rounded-chip border gap-gap text-ink-body",
	variants: {
		trailing: {
			none: "px-pad",
			remove: "pl-pad",
		},
		ground: {
			edge: "border-edge bg-surface",
			soft: "border-transparent bg-chip-neutral-soft",
		},
	},
	defaultVariants: { trailing: "none", ground: "edge" },
});

export const CHIP_DOT = matrix({
	base: "size-dot rounded-full shrink-0",
	variants: {
		family: {
			red: "bg-chip-red",
			amber: "bg-chip-amber",
			green: "bg-chip-green",
			teal: "bg-chip-teal",
			violet: "bg-chip-violet",
			pink: "bg-chip-pink",
		} satisfies Record<Exclude<ChipFamily, "neutral">, string>,
	},
});

export const FIELD = matrix({
	base: `min-h-control gap-gap rounded-control border bg-surface ${ANSWER}`,
	variants: {
		trailing: {
			none: "px-pad",
			act: "pl-pad pr-gap",
		},
		state: {
			rest: "border-edge",
			error: "border-edge-error",
		},
	},
	defaultVariants: { trailing: "none", state: "rest" },
});

export const CHECKBOX = matrix({
	base: `size-icon-control rounded-chip ${ANSWER}`,
	variants: {
		state: {
			unchecked: "border border-edge bg-surface",
			checked: "bg-toggle-on",
			mixed: "bg-toggle-on",
		},
	},
	defaultVariants: { state: "unchecked" },
});

export const ROW = matrix({
	base: `gap-gap px-pad py-gap rounded-row ${ANSWER}`,
	variants: {
		state: ROW_WASH,
	},
	defaultVariants: { state: "rest" },
});

export const ROW_TITLE = matrix({
	base: "text-body leading-body font-normal",
	variants: {
		lines: {
			name: "text-ink-body",
			dim: "text-ink-meta",
		},
	},
	defaultVariants: { lines: "name" },
});

export const ROW_MARK = matrix({
	base: "flex size-icon-control shrink-0 items-center justify-center rounded-chip whitespace-nowrap text-caption leading-caption font-semibold font-mono",
	variants: {
		family: {
			red: "bg-chip-red-soft text-chip-red-ink",
			amber: "bg-chip-amber-soft text-chip-amber-ink",
			green: "bg-chip-green-soft text-chip-green-ink",
			teal: "bg-chip-teal-soft text-chip-teal-ink",
			violet: "bg-chip-violet-soft text-chip-violet-ink",
			pink: "bg-chip-pink-soft text-chip-pink-ink",
			neutral: "bg-chip-neutral-soft text-chip-neutral-ink",
		} satisfies Record<ChipFamily, string>,
	},
});

export const ROW_STEP = matrix({
	base: "gap-gap text-meta leading-meta font-normal",
	variants: {
		state: {
			running: "text-ink-body",
			rest: "text-ink-meta",
		},
	},
	defaultVariants: { state: "rest" },
});

export const LINE_BOX = matrix({
	base: "",
	variants: {
		role: {
			body: "text-body leading-body",
			meta: "text-meta leading-meta",
			title: "text-title leading-title",
			heading: "text-heading leading-heading",
			code: "text-code leading-code",
			figure: "text-figure leading-figure",
			display: "text-display leading-display",
		},
	},
	defaultVariants: { role: "body" },
});

export const MENU = matrix({
	base: "",
	variants: {
		lines: {
			popover: "w-popover",
			sheet: "gap-gap p-gap",
		},
	},
	defaultVariants: { lines: "popover" },
});

export const MENU_GROUP = matrix({
	base: "",
	variants: {
		place: {
			first: "",
			after: "border-t border-edge pt-gap",
		},
	},
	defaultVariants: { place: "first" },
});

export const MENU_LABEL = matrix({
	base: "",
	variants: {
		kind: {
			act: "",
			destructive: "text-danger",
		},
	},
	defaultVariants: { kind: "act" },
});

export const METER_FILL = matrix({
	base: `size-full ${FILL_X}`,
	variants: {
		level: {
			under: "bg-ink-meta",
			near: "bg-chip-amber",
			over: "bg-danger",
			met: "bg-ok",
		},
	},
	defaultVariants: { level: "under" },
});

export const IMAGE = matrix({
	base: `border border-edge ${ANSWER}`,
	variants: {
		fit: {
			thumb: "size-[calc(4*var(--spacing-line-body))] rounded-control",
			mini: "size-[calc(var(--spacing-line-body)+var(--spacing-badge))] rounded-chip",
			content:
				"w-full max-h-[calc(20*var(--spacing-line-body))] self-center rounded-card",
			tile: "h-[calc(8*var(--spacing-line-body))] max-w-full rounded-control",
		},
		state: {
			rest: "",
			loading: "bg-skeleton",
			error: "gap-gap p-gap bg-group",
		},
	},
	defaultVariants: { fit: "content", state: "rest" },
});

export const IMAGE_PICTURE = matrix({
	base: "",
	variants: {
		fit: {
			thumb: "size-full",
			mini: "size-full",
			content: "w-full max-h-[calc(20*var(--spacing-line-body))]",
			tile: "size-full",
		},
	},
	defaultVariants: { fit: "content" },
});

export const PAINT = matrix({
	base: "bg-skeleton",
	variants: {
		kind: {
			glyphs: "text-transparent rounded-chip",
			box: "",
			control: "border-transparent",
		},
	},
});
