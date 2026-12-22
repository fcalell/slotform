import {
	chromaInGamut,
	contrastRatio,
	type Lab,
	labToOklch,
	luminance,
	mixLab,
	oklchToLab,
	oklchToRgb,
	veiledLuminance,
} from "./oklch.ts";
import { record } from "./record.ts";
import {
	nativeMeasurePx,
	sizesFor,
	spacingFor,
	typeFor,
	widthPx,
} from "./scales.ts";
import { type ParsedTheme, parseTheme, type Theme } from "./schema.ts";
import {
	BREAKPOINT_PX,
	BREAKPOINTS,
	type Breakpoint,
	COLOR_NAMES,
	COLORS,
	type ColorName,
	type ColorValue,
	type ContrastGrounds,
	DENSITIES,
	type Density,
	DURATIONS,
	type Duration,
	EASING,
	type Easing,
	FLAT_OUTLINE,
	FONT_FALLBACKS,
	type FontRole,
	fallbackFace,
	type Hue,
	KNOB_DEFAULTS,
	type Knobs,
	LABEL,
	LOADING_REGIONS,
	type LoadingPaint,
	type LoadingRegion,
	MEASURE_CHARACTERS,
	MEASURES,
	type Measure,
	MODES,
	MOTION_KNOBS,
	type Mode,
	type MotionKnobName,
	PX_WIDTHS,
	RADIUS_ROLES,
	type RadiusRole,
	radiusPx,
	SHADOW_ELEVATIONS,
	SHADOW_INK,
	SHADOW_LAYERS,
	type ShadowElevation,
	type Size,
	type SpacingRole,
	TRACKED_ROLES,
	type TrackedRole,
	TYPE_TRACKING,
	type TypeRole,
	type Width,
} from "./tokens.ts";

export interface ResolvedTheme {
	defaultMode: Mode | undefined;
	loading: Record<LoadingRegion, LoadingPaint>;
	knobs: Knobs;
	colors: Record<Mode, Record<ColorName, string>>;
	shadows: Record<Mode, Record<ShadowElevation, string>>;
	type: Record<Density, Record<TypeRole, { size: string; leading: string }>>;
	tracking: Record<TrackedRole, string>;
	spacing: Record<Density, Record<SpacingRole, string>>;
	sizes: Record<Density, Record<Size, string>>;
	radii: Record<RadiusRole, string>;
	widths: Record<Width, string>;
	nativeMeasures: Record<Measure, string>;
	breakpoints: Record<Breakpoint, string>;
	fonts: Record<FontRole, string>;
	motion: {
		durations: Record<Duration, number>;
		loop: number;
		pulse: number;
		tick: number;
		press: number;
		lift: number;
		easings: Record<Easing, readonly [number, number, number, number]>;
	};
}

function motionKnob(name: MotionKnobName): number {
	const knob = MOTION_KNOBS.find((entry) => entry.name === name);
	if (!knob) throw new Error(`no motion knob ${name}`);
	return knob.default;
}

function round3(value: number): number {
	return Math.round(value * 1000) / 1000;
}

function num(value: number): string {
	return String(round3(value));
}

interface Resolved {
	l: number;
	c: number;
	h: number;
	alpha: number | undefined;
}

function format(color: Resolved): string {
	const c = num(color.c);
	const h = c === "0" ? "0" : num(color.h);
	const base = `${num(color.l)} ${c} ${h}`;
	return color.alpha === undefined
		? `oklch(${base})`
		: `oklch(${base} / ${num(color.alpha)})`;
}

function hueOf(hue: Hue, knobs: Knobs): number {
	if (hue === "accent") return knobs.hue.accent;
	if (hue === "cast") return knobs.hue.cast;
	return hue;
}

function literal(value: ColorValue, knobs: Knobs): Resolved {
	const h = hueOf(value.hue, knobs);
	return {
		l: value.l,
		c: chromaInGamut(value.l, value.c, h),
		h,
		alpha: value.alpha,
	};
}

const CONTRAST_STEP = 0.005;

function meetGrounds(
	color: Resolved,
	contracts: readonly ContrastGrounds[],
	grounds: readonly number[],
): Resolved {
	let current = color;
	for (let step = 0; step < 100; step++) {
		const y = luminance(current.l, current.c, current.h);
		const short = contracts.findIndex(
			(contract, index) =>
				contrastRatio(y, grounds[index] ?? 0) < contract.ratio,
		);
		if (short === -1) return current;
		const darker = (grounds[short] ?? 0) > y;
		const l = round3(current.l + (darker ? -CONTRAST_STEP : CONTRAST_STEP));
		current = { ...current, l, c: chromaInGamut(l, color.c, current.h) };
	}
	throw new Error(
		`[${LABEL}] no lightness holds the contract at hue ${color.h}`,
	);
}

function lab(color: Resolved): Lab {
	return oklchToLab(color.l, color.c, color.h);
}

const BLACK: Lab = { l: 0, a: 0, b: 0 };

function resolveMode(mode: Mode, knobs: Knobs): Record<ColorName, string> {
	const memo = new Map<ColorName, Resolved>();
	const visiting = new Set<ColorName>();
	const ground = (contract: ContrastGrounds): number => {
		const on = resolve(contract.on);
		if (contract.under === undefined) return luminance(on.l, on.c, on.h);
		const veil = resolve(contract.under);
		return veiledLuminance(veil, veil.alpha ?? 1, on);
	};
	const resolve = (name: ColorName): Resolved => {
		const done = memo.get(name);
		if (done) return done;
		if (visiting.has(name)) {
			throw new Error(`[${LABEL}] ${name} resolves through itself`);
		}
		visiting.add(name);
		const declaration = COLORS[name];
		let color: Resolved;
		if ("alias" in declaration) {
			color = resolve(declaration.alias);
		} else if ("veil" in declaration) {
			color = { ...resolve(declaration.veil), alpha: declaration.alpha };
		} else if ("mix" in declaration) {
			const from = lab(resolve(declaration.mix));
			const target =
				typeof declaration.toward === "string"
					? declaration.toward
					: declaration.toward[mode];
			const toward = target === "black" ? BLACK : lab(resolve(target));
			const [l, c, h] = labToOklch(
				mixLab(from, toward, declaration.amount),
			).map(round3);
			color = {
				l: l ?? 0,
				c: chromaInGamut(l ?? 0, c ?? 0, h ?? 0),
				h: h ?? 0,
				alpha: undefined,
			};
			const grounds = declaration.grounds?.[mode];
			if (grounds) color = meetGrounds(color, grounds, grounds.map(ground));
		} else {
			const value = declaration[mode];
			color = literal(value, knobs);
			if (value.grounds) {
				color = meetGrounds(color, value.grounds, value.grounds.map(ground));
			}
		}
		visiting.delete(name);
		memo.set(name, color);
		return color;
	};
	const treated = (name: ColorName): ColorName =>
		knobs.edges === "strong" && (name === "edge" || name === "edge-raised")
			? "edge-strong"
			: name;
	return record(COLOR_NAMES, (name) => format(resolve(treated(name))));
}

function shadowsFor(mode: Mode, knobs: Knobs): Record<ShadowElevation, string> {
	const ink = SHADOW_INK[mode];
	const [r, g, b] = oklchToRgb(ink.l, ink.c, hueOf(ink.hue, knobs));
	if (knobs.elevation === "flat")
		return record(
			SHADOW_ELEVATIONS,
			() => `0 0 0 1px rgba(${r}, ${g}, ${b}, ${FLAT_OUTLINE[mode]})`,
		);
	return record(SHADOW_ELEVATIONS, (elevation) =>
		SHADOW_LAYERS[elevation][mode]
			.map(
				({ y, blur, alpha }) =>
					`0 ${y}px ${blur}px rgba(${r}, ${g}, ${b}, ${alpha})`,
			)
			.join(", "),
	);
}

function knobsOf(parsed: ParsedTheme): Knobs {
	const accent = parsed.hue?.accent ?? KNOB_DEFAULTS.hue.accent;
	return {
		hue: { accent, cast: parsed.hue?.cast ?? accent },
		radius: parsed.radius ?? KNOB_DEFAULTS.radius,
		edges: parsed.edges ?? KNOB_DEFAULTS.edges,
		elevation: parsed.elevation ?? KNOB_DEFAULTS.elevation,
		size: parsed.size ?? KNOB_DEFAULTS.size,
		fonts: {
			sans: parsed.fonts?.sans ?? KNOB_DEFAULTS.fonts.sans,
			mono: parsed.fonts?.mono ?? KNOB_DEFAULTS.fonts.mono,
		},
	};
}

function quoted(family: string): string {
	return `"${family.replace(/[\\"]/g, (ch) => `\\${ch}`)}"`;
}

function fontStack(family: string, role: FontRole): string {
	return `${quoted(family)}, ${quoted(fallbackFace(family))}, ${FONT_FALLBACKS[role]}`;
}

export function deriveTheme(theme: Theme = {}): ResolvedTheme {
	const parsed = parseTheme(theme);
	const knobs = knobsOf(parsed);
	const colors = record(MODES, (mode) => resolveMode(mode, knobs));
	const shadows = record(MODES, (mode) => shadowsFor(mode, knobs));
	return {
		defaultMode: parsed.defaultMode,
		loading: record(
			LOADING_REGIONS,
			(region) => parsed.loading?.[region] ?? "pulse",
		),
		knobs,
		colors,
		shadows,
		type: record(DENSITIES, (density) => typeFor(density, knobs.size)),
		tracking: record(TRACKED_ROLES, (role) => TYPE_TRACKING[role]),
		spacing: record(DENSITIES, (density) => spacingFor(density, knobs.size)),
		sizes: record(DENSITIES, (density) => sizesFor(density, knobs.size)),
		radii: record(RADIUS_ROLES, (role) => `${radiusPx(role, knobs.radius)}px`),
		widths: {
			...record(MEASURES, (width) => `${MEASURE_CHARACTERS[width]}ch`),
			...record(PX_WIDTHS, (width) => `${widthPx(width, knobs.size)}px`),
		},
		nativeMeasures: record(
			MEASURES,
			(measure) => `${nativeMeasurePx(measure, knobs.size)}px`,
		),
		breakpoints: record(BREAKPOINTS, (bp) => `${BREAKPOINT_PX[bp]}px`),
		fonts: {
			sans: fontStack(knobs.fonts.sans, "sans"),
			mono: fontStack(knobs.fonts.mono, "mono"),
		},
		motion: {
			durations: record(DURATIONS, (rung) => motionKnob(rung)),
			loop: motionKnob("loop"),
			pulse: motionKnob("pulse"),
			tick: motionKnob("tick"),
			press: motionKnob("press"),
			lift: motionKnob("lift"),
			easings: { ...EASING },
		},
	};
}
