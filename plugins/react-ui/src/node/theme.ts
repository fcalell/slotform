import type { ResolvedTheme } from "@slotform/ui-core/derive";
import {
	densityTokens,
	modeTokens,
	RAISED_GROUND_TOKENS,
	reducedMotionTokens,
	rootTokens,
	SOFT_GROUND_TOKENS,
	shadowUtilities,
	themeTokens,
} from "@slotform/ui-core/emit";
import {
	COLOR_NAMES,
	DURATIONS,
	EASINGS,
	LABEL_TRACKING_NAME,
	MODES,
	RADIUS_ROLES,
	RAISED_GROUNDS,
	SHADOW_ELEVATIONS,
	SIZES,
	SOFT_GROUNDS,
	SPACING_ROLES,
	TRACKED_ROLES,
	TYPE_ROLES,
	WIDTHS,
} from "@slotform/ui-core/tokens";
import { DESKTOP_MEDIA, TOUCH_MEDIA } from "../density.ts";
import type { CssBlock, CssLayer, CssSourceInline } from "../types.ts";
import { renderMediaRule, renderRule } from "./codegen.ts";

const WEB_ONLY: Record<string, string> = {
	"--animate-content-show":
		"content-show var(--transition-duration-base) var(--ease-out)",
	"--animate-content-hide":
		"content-hide var(--transition-duration-base) var(--ease-in)",
	"--animate-spin": "spin var(--transition-duration-loop) linear infinite",
};

export function themeBlock(resolved: ResolvedTheme): CssBlock {
	return {
		kind: "theme",
		declarations: { ...themeTokens(resolved), ...WEB_ONLY },
	};
}

export function tokenSources(): CssSourceInline[] {
	const set = (names: readonly string[]) => `{${names.join(",")}}`;
	return [
		`{bg,text,border,outline,divide}-${set(COLOR_NAMES)}`,
		`{p,px,py,pt,pb,pl,pr,gap,gap-x,gap-y,w}-${set(SPACING_ROLES)}`,
		`{h,w,min-h,min-w,max-w,size,p,translate-x}-${set(SIZES)}`,
		`{w,min-w,max-w}-${set(WIDTHS)}`,
		`{text,leading}-${set(TYPE_ROLES)}`,
		`tracking-${set([...TRACKED_ROLES, LABEL_TRACKING_NAME])}`,
		`rounded-${set(RADIUS_ROLES)}`,
		`shadow-${set(SHADOW_ELEVATIONS)}`,
		`duration-${set([...DURATIONS, "loop"])}`,
		`ease-${set(EASINGS)}`,
	];
}

export function shadowBlocks(): CssBlock[] {
	return Object.entries(shadowUtilities()).map(([name, declarations]) => ({
		kind: "utility",
		name,
		declarations,
	}));
}

export function rootLayer(resolved: ResolvedTheme): CssLayer {
	return { name: "base", content: renderRule(":root", rootTokens(resolved)) };
}

const PINNED_DESKTOP = ':root[data-density="desktop"]';
const PINNED_TOUCH = ':root[data-density="touch"]';

export function densityLayer(resolved: ResolvedTheme): CssLayer {
	const desktop = densityTokens(resolved, "desktop");
	const rules = [
		renderMediaRule(DESKTOP_MEDIA, renderRule(":root", desktop)),
		renderMediaRule(
			DESKTOP_MEDIA,
			renderRule(PINNED_TOUCH, densityTokens(resolved, "touch")),
		),
		renderRule(PINNED_DESKTOP, desktop),
	];
	return { name: "base", content: rules.join("\n") };
}

const slot = (selector: string) => `${selector} & {\n\t@slot;\n}`;

export function touchVariant(): CssBlock {
	return {
		kind: "variant",
		name: "touch",
		content: [
			slot(PINNED_TOUCH),
			renderMediaRule(TOUCH_MEDIA, slot(':root:not([data-density="desktop"])')),
		].join("\n"),
	};
}

export function safeAreaUtilities(): CssBlock[] {
	return [
		{
			kind: "utility",
			name: "pb-safe",
			declarations: { "padding-bottom": "env(safe-area-inset-bottom)" },
		},
		{
			kind: "utility",
			name: "pt-safe",
			declarations: { "padding-top": "env(safe-area-inset-top)" },
		},
	];
}

export function modeLayer(resolved: ResolvedTheme): CssLayer {
	const rules = MODES.map((mode) =>
		renderRule(`.${mode}`, {
			"color-scheme": mode,
			...modeTokens(resolved, mode),
		}),
	);
	rules.push(
		renderRule(
			RAISED_GROUNDS.map((ground) => `.bg-${ground}`).join(", "),
			RAISED_GROUND_TOKENS,
		),
		renderRule(
			SOFT_GROUNDS.map((ground) => `.bg-${ground}`).join(", "),
			SOFT_GROUND_TOKENS,
		),
	);
	return { name: "base", content: rules.join("\n") };
}

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

export function motionLayer(): CssLayer {
	return {
		name: "base",
		content: renderMediaRule(
			REDUCED_MOTION,
			renderRule(":root", reducedMotionTokens()),
		),
	};
}
