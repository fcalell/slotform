import { cva } from "class-variance-authority";
import type { RosterEntry } from "./shared.ts";
import { FILL_X, matrix } from "./shared.ts";

export const bannerEntry: RosterEntry = {
	states: ["rest", "disabled", "pending"],
};

function aliased<T extends { active: string; waiting: string }>(own: T) {
	return { ...own, running: own.active, idle: own.waiting };
}

const BANNER = matrix({
	base: "rounded-control px-pad py-gap gap-gap text-old-body leading-old-body text-ink-body",
	variants: {
		tone: aliased({
			active: "bg-accent-soft",
			waiting: "bg-chip-neutral-soft",
			done: "bg-ok-soft",
			attention: "bg-warn-soft",
			failed: "bg-danger-soft",
		}),
	},
	defaultVariants: { tone: "active" },
});
export const banner = cva(BANNER.base, BANNER);

const BANNER_GLYPH = matrix({
	base: "",
	variants: {
		tone: aliased({
			active: "text-accent-ink",
			waiting: "text-ink-meta",
			done: "text-ok",
			attention: "text-warn",
			failed: "text-danger",
		}),
	},
	defaultVariants: { tone: "active" },
});
export const bannerGlyph = cva(BANNER_GLYPH.base, BANNER_GLYPH);

export const BANNER_ROW = "gap-gap";
export const BANNER_MAIN = "gap-gap";

export const PENDING_ROW = "gap-gap";
export const PENDING_TRACK =
	"rounded-control bg-group min-h-control px-pad gap-gap";
export const PENDING_FILL = `h-[calc(2*var(--spacing-hairline))] bg-ink-meta ${FILL_X}`;
export const PENDING_LEFT =
	"tabular-nums text-meta leading-meta font-normal text-ink-meta";
export const PENDING_BAR = "gap-gap";
