import type { ResolvedTheme } from "./derive.ts";
import {
	BREAKPOINTS,
	COLOR_NAMES,
	type Density,
	DURATIONS,
	EASINGS,
	FONT_ROLES,
	HAIRLINE_PX,
	LABEL_TRACKING,
	LABEL_TRACKING_NAME,
	MEASURES,
	MOTION_KNOBS,
	type Mode,
	type MotionKnobName,
	PULSE_LOW,
	RADIUS_ROLES,
	RING_EDGE_OFFSET_PX,
	RING_OFFSET_PX,
	RING_PX,
	SHADOW_ELEVATIONS,
	type ShadowElevation,
	SIZES,
	SPACING_ROLES,
	STACK_ORDER,
	TRACKED_ROLES,
	TYPE_ROLES,
	type TypeRole,
	WIDTHS,
	ZEROED_NAMESPACES,
} from "./tokens.ts";

export type ShadowUtility = `shadow-${ShadowElevation}`;

export function themeTokens(resolved: ResolvedTheme): Record<string, string> {
	const tokens: Record<string, string> = {};
	for (const namespace of ZEROED_NAMESPACES) tokens[namespace] = "initial";
	Object.assign(tokens, densityTokens(resolved, "touch"));
	for (const role of TRACKED_ROLES) {
		tokens[`--text-${role}--letter-spacing`] = resolved.tracking[role];
	}
	for (const role of TRACKED_ROLES) {
		tokens[`--tracking-${role}`] = resolved.tracking[role];
	}
	tokens[`--tracking-${LABEL_TRACKING_NAME}`] = LABEL_TRACKING;
	for (const role of RADIUS_ROLES) {
		tokens[`--radius-${role}`] = resolved.radii[role];
	}
	for (const width of WIDTHS) {
		tokens[`--container-${width}`] = resolved.widths[width];
	}
	for (const bp of BREAKPOINTS) {
		tokens[`--breakpoint-${bp}`] = resolved.breakpoints[bp];
	}
	for (const role of FONT_ROLES) {
		tokens[`--font-${role}`] = resolved.fonts[role];
	}
	for (const knob of MOTION_KNOBS) {
		tokens[knob.cssVar] = `${knob.default}${knob.unit}`;
	}
	for (const easing of EASINGS) {
		tokens[`--ease-${easing}`] =
			`cubic-bezier(${resolved.motion.easings[easing].join(", ")})`;
	}
	tokens["--default-transition-duration"] = "var(--transition-duration-base)";
	tokens["--default-transition-timing-function"] = "var(--ease-out)";
	tokens["--default-border-width"] = "var(--hairline)";
	for (const name of COLOR_NAMES) {
		tokens[`--color-${name}`] = resolved.colors.light[name];
	}
	return tokens;
}

export function rootTokens(resolved: ResolvedTheme): Record<string, string> {
	const tokens: Record<string, string> = {
		"--hairline": `${HAIRLINE_PX}px`,
		...ringTokens((px) => `${px}px`),
		"--pulse-low": `${Math.round(PULSE_LOW * 100)}%`,
	};
	STACK_ORDER.forEach((layer, at) => {
		tokens[`--layer-${layer}`] = String(at + 1);
	});
	for (const elevation of SHADOW_ELEVATIONS) {
		tokens[`--shadow-${elevation}`] = resolved.shadows.light[elevation];
	}
	return tokens;
}

export function densityTokens(
	resolved: ResolvedTheme,
	density: Density,
): Record<string, string> {
	const tokens: Record<string, string> = {};
	for (const role of TYPE_ROLES) {
		const { size, leading } = resolved.type[density][role];
		Object.assign(tokens, typeTokens(role, size, leading));
	}
	for (const role of SPACING_ROLES) {
		tokens[`--spacing-${role}`] = resolved.spacing[density][role];
	}
	for (const size of SIZES) {
		tokens[`--spacing-${size}`] = resolved.sizes[density][size];
	}
	return tokens;
}

function typeTokens<T>(role: TypeRole, size: T, leading: T): Record<string, T> {
	return {
		[`--text-${role}`]: size,
		[`--text-${role}--line-height`]: leading,
		[`--leading-${role}`]: leading,
	};
}

function ringTokens<T>(scale: (px: number) => T): Record<string, T> {
	return {
		"--focus-ring": scale(RING_PX),
		"--focus-ring-offset": scale(RING_OFFSET_PX),
		"--focus-ring-edge-offset": scale(RING_EDGE_OFFSET_PX),
	};
}

const STILLED: readonly MotionKnobName[] = [...DURATIONS, "tick"];
export function reducedMotionTokens(): Record<string, string> {
	const tokens: Record<string, string> = {};
	for (const knob of MOTION_KNOBS) {
		if (STILLED.includes(knob.name)) tokens[knob.cssVar] = `0${knob.unit}`;
	}
	return tokens;
}

export function modeTokens(
	resolved: ResolvedTheme,
	mode: Mode,
): Record<string, string> {
	const tokens: Record<string, string> = {};
	for (const name of COLOR_NAMES) {
		tokens[`--color-${name}`] = resolved.colors[mode][name];
	}
	for (const elevation of SHADOW_ELEVATIONS) {
		tokens[`--shadow-${elevation}`] = resolved.shadows[mode][elevation];
	}
	return tokens;
}

export const RAISED_GROUND_TOKENS: Record<string, string> = {
	"--color-edge": "var(--color-edge-raised)",
};

export const SOFT_GROUND_TOKENS: Record<string, string> = {
	"--color-edge": "var(--color-edge-strong)",
};

export function shadowUtilities(): Record<
	ShadowUtility,
	Record<string, string>
> {
	const utilities = {} as Record<ShadowUtility, Record<string, string>>;
	for (const elevation of SHADOW_ELEVATIONS) {
		utilities[`shadow-${elevation}`] = {
			"box-shadow": `var(--shadow-${elevation})`,
		};
	}
	return utilities;
}

export function nativeMeasureTokens(
	resolved: ResolvedTheme,
): Record<string, string> {
	const tokens: Record<string, string> = {};
	for (const measure of MEASURES) {
		tokens[`--container-${measure}`] = resolved.nativeMeasures[measure];
	}
	return tokens;
}
