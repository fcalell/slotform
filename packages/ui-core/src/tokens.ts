export const LABEL = "@slotform/ui-core";

export const MODES = ["light", "dark"] as const;
export type Mode = (typeof MODES)[number];

export const DENSITIES = ["touch", "desktop"] as const;
export type Density = (typeof DENSITIES)[number];

export const FONT_ROLES = ["sans", "mono"] as const;
export type FontRole = (typeof FONT_ROLES)[number];

export const EDGE_TREATMENTS = ["quiet", "strong"] as const;
export type EdgeTreatment = (typeof EDGE_TREATMENTS)[number];

export const ELEVATION_TREATMENTS = ["shadow", "flat"] as const;
export type ElevationTreatment = (typeof ELEVATION_TREATMENTS)[number];

export interface Knobs {
	hue: { accent: number; cast: number };
	radius: number;
	edges: EdgeTreatment;
	elevation: ElevationTreatment;
	size: number;
	fonts: Record<FontRole, string>;
}

export const KNOB_DEFAULTS: {
	hue: { accent: number };
	radius: number;
	edges: EdgeTreatment;
	elevation: ElevationTreatment;
	size: number;
	fonts: Record<FontRole, string>;
} = {
	hue: { accent: 264 },
	radius: 6,
	edges: "quiet",
	elevation: "shadow",
	size: 13,
	fonts: { sans: "Plus Jakarta Sans", mono: "IBM Plex Mono" },
};

export const SIZE_MIN = 12;
export const SIZE_MAX = 18;

const CHIP_HUES = ["red", "amber", "green", "teal", "violet", "pink"] as const;
type ChipHue = (typeof CHIP_HUES)[number];

export const CHIP_FAMILIES = [...CHIP_HUES, "neutral"] as const;
export type ChipFamily = (typeof CHIP_FAMILIES)[number];

export const AVATAR_STEPS = [1, 2, 3, 4, 5, 6, 7, 8] as const;
export type AvatarStep = (typeof AVATAR_STEPS)[number];

export const COLOR_GROUPS = {
	surfaces: [
		"canvas",
		"surface",
		"group",
		"band",
		"raised",
		"edge",
		"edge-raised",
		"edge-strong",
		"grid",
		"scrim",
	],
	inks: ["ink-body", "ink-meta", "ink-mark"],
	accent: ["accent", "on-accent", "accent-soft", "accent-ink", "accent-edge"],
	status: [
		"ok",
		"ok-soft",
		"ok-edge",
		"warn",
		"warn-soft",
		"warn-edge",
		"danger",
		"danger-soft",
		"danger-edge",
		"neutral-soft",
	],
	chips: [
		...CHIP_HUES.flatMap(
			(family) =>
				[
					`chip-${family}`,
					`chip-${family}-soft`,
					`chip-${family}-ink`,
				] as const,
		),
		"chip-neutral-soft",
		"chip-neutral-ink",
	],
	chart: CHIP_FAMILIES.map((family) => `chart-${family}` as const),
	avatars: AVATAR_STEPS.flatMap(
		(step) => [`avatar-${step}`, `avatar-${step}-ink`] as const,
	),
	washes: [
		"wash-hover",
		"wash-press",
		"wash-selected",
		"wash-selected-hover",
		"skeleton",
		"fill-disabled",
		"fill-neutral",
		"fill-badge",
	],
	places: [
		"ring",
		"selected-outline",
		"edge-hover",
		"edge-error",
		"ink-error",
		"ink-disabled",
	],
	acts: [
		"act-accent",
		"on-act-accent",
		"act-accent-hover",
		"act-accent-press",
		"act-accent-pending",
		"act-danger",
		"on-act-danger",
		"act-danger-hover",
		"act-danger-press",
		"act-danger-pending",
	],
	switch: [
		"switch-off",
		"switch-off-hover",
		"toggle-on",
		"toggle-on-hover",
		"switch-thumb",
	],
	qr: ["qr-tile", "qr-ink"],
} as const;
export type ColorGroup = keyof typeof COLOR_GROUPS;

export const COLOR_NAMES: readonly ColorName[] =
	Object.values(COLOR_GROUPS).flat();
export type ColorName = (typeof COLOR_GROUPS)[ColorGroup][number];

export type Hue = number | "accent" | "cast";

export interface ContrastGrounds {
	on: ColorName;
	under?: ColorName;
	ratio: number;
}

export interface ColorValue {
	l: number;
	c: number;
	hue: Hue;
	alpha?: number;
	grounds?: readonly ContrastGrounds[];
}

export const RAISED_GROUNDS = [
	"group",
	"raised",
] as const satisfies readonly ColorName[];

export const SOFT_GROUNDS = [
	"accent-soft",
	"ok-soft",
	"warn-soft",
	"danger-soft",
	"chip-neutral-soft",
] as const satisfies readonly ColorName[];

export type MixTarget = ColorName | "black";

export type ColorDeclaration =
	| { light: ColorValue; dark: ColorValue }
	| { alias: ColorName }
	| { veil: ColorName; alpha: number }
	| {
			mix: ColorName;
			toward: MixTarget | Record<Mode, MixTarget>;
			amount: number;
			grounds?: Record<Mode, readonly ContrastGrounds[]>;
	  };

function neutral(l: number, c: number, alpha?: number): ColorValue {
	return alpha === undefined
		? { l, c, hue: "cast" }
		: { l, c, hue: "cast", alpha };
}

function accent(l: number, c: number): ColorValue {
	return { l, c, hue: "accent" };
}

const WHITE: ColorValue = { l: 1, c: 0, hue: 0 };

const CHIP: Record<
	ChipHue,
	{ hue: number; light: [number, number]; dark: [number, number] }
> = {
	red: { hue: 25, light: [0.56, 0.2], dark: [0.75, 0.147] },
	amber: { hue: 85, light: [0.62, 0.13], dark: [0.75, 0.15] },
	green: { hue: 145, light: [0.5, 0.154], dark: [0.6, 0.185] },
	teal: { hue: 195, light: [0.61, 0.102], dark: [0.71, 0.118] },
	violet: { hue: 305, light: [0.51, 0.2], dark: [0.65, 0.2] },
	pink: { hue: 350, light: [0.51, 0.2], dark: [0.6, 0.2] },
};

const CHIP_SOFT_LIGHT: Record<ChipHue, number> = {
	red: 0.026,
	amber: 0.035,
	green: 0.035,
	teal: 0.035,
	violet: 0.032,
	pink: 0.031,
};

const CHIP_INK_LIGHT: Record<ChipHue, number> = {
	red: 0.1,
	amber: 0.085,
	green: 0.1,
	teal: 0.07,
	violet: 0.1,
	pink: 0.1,
};

const CHIP_INK_DARK: Record<ChipHue, number> = {
	red: 0.068,
	amber: 0.08,
	green: 0.08,
	teal: 0.08,
	violet: 0.078,
	pink: 0.08,
};

type ChipColor =
	`chip-${ChipHue}` | `chip-${ChipFamily}-soft` | `chip-${ChipFamily}-ink`;

function chipColors(): Record<ChipColor, ColorDeclaration> {
	const out = {
		"chip-neutral-soft": { alias: "fill-neutral" },
		"chip-neutral-ink": { alias: "ink-body" },
	} as Record<ChipColor, ColorDeclaration>;
	for (const family of CHIP_HUES) {
		const { hue, light, dark } = CHIP[family];
		out[`chip-${family}`] = {
			light: { l: light[0], c: light[1], hue },
			dark: { l: dark[0], c: dark[1], hue },
		};
		out[`chip-${family}-soft`] = {
			light: { l: 0.945, c: CHIP_SOFT_LIGHT[family], hue },
			dark: { l: 0.3, c: 0.05, hue },
		};
		out[`chip-${family}-ink`] = {
			light: { l: 0.42, c: CHIP_INK_LIGHT[family], hue },
			dark: { l: 0.87, c: CHIP_INK_DARK[family], hue },
		};
	}
	return out;
}

const CHART: Record<
	ChipFamily,
	{ light: [number, number]; dark: [number, number] }
> = {
	red: { light: [0.63, 0.12], dark: [0.55, 0.088] },
	amber: { light: [0.62, 0.078], dark: [0.54, 0.09] },
	green: { light: [0.61, 0.092], dark: [0.53, 0.111] },
	teal: { light: [0.61, 0.061], dark: [0.53, 0.071] },
	violet: { light: [0.63, 0.12], dark: [0.55, 0.12] },
	pink: { light: [0.63, 0.12], dark: [0.555, 0.12] },
	neutral: { light: [0.62, 0.012], dark: [0.57, 0.01] },
};

function chartColors(): Record<`chart-${ChipFamily}`, ColorDeclaration> {
	const out = {} as Record<`chart-${ChipFamily}`, ColorDeclaration>;
	for (const family of CHIP_HUES) {
		const { hue } = CHIP[family];
		const { light, dark } = CHART[family];
		out[`chart-${family}`] = {
			light: { l: light[0], c: light[1], hue },
			dark: { l: dark[0], c: dark[1], hue },
		};
	}
	out["chart-neutral"] = {
		light: neutral(CHART.neutral.light[0], CHART.neutral.light[1]),
		dark: neutral(CHART.neutral.dark[0], CHART.neutral.dark[1]),
	};
	return out;
}

const AVATAR: Record<
	AvatarStep,
	{ hue: number; fill: [number, number]; ink: [number, number] }
> = {
	1: { hue: 20, fill: [0.062, 0.08], ink: [0.1, 0.04] },
	2: { hue: 60, fill: [0.07, 0.08], ink: [0.088, 0.05] },
	3: { hue: 100, fill: [0.07, 0.08], ink: [0.078, 0.05] },
	4: { hue: 150, fill: [0.07, 0.08], ink: [0.1, 0.05] },
	5: { hue: 190, fill: [0.07, 0.068], ink: [0.064, 0.05] },
	6: { hue: 230, fill: [0.07, 0.078], ink: [0.074, 0.047] },
	7: { hue: 270, fill: [0.057, 0.08], ink: [0.1, 0.037] },
	8: { hue: 320, fill: [0.07, 0.08], ink: [0.1, 0.05] },
};

type AvatarColor = `avatar-${AvatarStep}` | `avatar-${AvatarStep}-ink`;

function avatarColors(): Record<AvatarColor, ColorDeclaration> {
	const out = {} as Record<AvatarColor, ColorDeclaration>;
	for (const step of AVATAR_STEPS) {
		const { hue, fill, ink } = AVATAR[step];
		out[`avatar-${step}`] = {
			light: { l: 0.88, c: fill[0], hue },
			dark: { l: 0.4, c: fill[1], hue },
		};
		out[`avatar-${step}-ink`] = {
			light: { l: 0.38, c: ink[0], hue },
			dark: { l: 0.92, c: ink[1], hue },
		};
	}
	return out;
}

const DANGER_LIGHT: ColorValue = {
	l: 0.55,
	c: 0.19,
	hue: 25,
	grounds: [{ on: "group", under: "wash-press", ratio: 4.5 }],
};

export const CONTRAST_GROUNDS = ["canvas", "surface", "group"] as const;

const META_GROUNDS: readonly ContrastGrounds[] = [
	{ on: "neutral-soft", ratio: 4.5 },
	...CONTRAST_GROUNDS.map((on) => ({ on, ratio: 4.5 })),
	{ on: "surface", under: "wash-selected", ratio: 4.5 },
];

const MARK_GROUNDS: readonly ContrastGrounds[] = [
	...CONTRAST_GROUNDS.map((on) => ({ on, ratio: 3 })),
	{ on: "surface", under: "wash-selected", ratio: 3 },
];

const ACCENT_INK_GROUNDS: readonly ContrastGrounds[] = [
	{ on: "group", ratio: 4.5 },
	{ on: "canvas", ratio: 3 },
	{ on: "accent-soft", under: "wash-press", ratio: 4.5 },
];

function pendingGrounds(
	label: ColorName,
): Record<Mode, readonly ContrastGrounds[]> {
	const grounds = [{ on: label, ratio: 3 }];
	return { light: grounds, dark: grounds };
}

const EDGE_STRONG_GROUNDS: readonly ContrastGrounds[] = [
	{ on: "surface", under: "wash-press", ratio: 3 },
	{ on: "surface", under: "wash-selected", ratio: 3 },
	{ on: "accent-soft", ratio: 3 },
	{ on: "ok-soft", ratio: 3 },
	{ on: "warn-soft", ratio: 3 },
	{ on: "danger-soft", ratio: 3 },
	{ on: "canvas", under: "chip-neutral-soft", ratio: 3 },
	{ on: "surface", under: "chip-neutral-soft", ratio: 3 },
	{ on: "group", under: "chip-neutral-soft", ratio: 3 },
];

export const COLORS: Record<ColorName, ColorDeclaration> = {
	canvas: { light: neutral(0.974, 0.002), dark: neutral(0.16, 0.005) },
	surface: { light: WHITE, dark: neutral(0.207, 0.006) },
	group: { light: neutral(0.947, 0.004), dark: neutral(0.25, 0.007) },
	band: { alias: "surface" },
	raised: { light: WHITE, dark: neutral(0.25, 0.007) },
	edge: { light: neutral(0.915, 0.004), dark: neutral(0.298, 0.008) },
	"edge-raised": { light: neutral(0.915, 0.004), dark: neutral(0.332, 0.008) },
	"edge-strong": {
		light: { ...neutral(0.7, 0.012), grounds: EDGE_STRONG_GROUNDS },
		dark: { ...neutral(0.53, 0.01), grounds: EDGE_STRONG_GROUNDS },
	},
	grid: { light: neutral(0.843, 0.004), dark: neutral(0.315, 0.008) },
	scrim: {
		light: neutral(0.2, 0.01, 0.45),
		dark: { l: 0, c: 0, hue: 0, alpha: 0.5 },
	},
	"ink-body": { light: neutral(0.2, 0.008), dark: neutral(0.97, 0.002) },
	"ink-meta": {
		light: { ...neutral(0.45, 0.012), grounds: META_GROUNDS },
		dark: { ...neutral(0.76, 0.01), grounds: META_GROUNDS },
	},
	"ink-mark": {
		light: { ...neutral(0.61, 0.01), grounds: MARK_GROUNDS },
		dark: { ...neutral(0.575, 0.01), grounds: MARK_GROUNDS },
	},
	accent: {
		light: accent(0.52, 0.19),
		dark: { ...accent(0.52, 0.19), grounds: [{ on: "group", ratio: 3 }] },
	},
	"on-accent": { light: WHITE, dark: WHITE },
	"accent-soft": { light: accent(0.95, 0.023), dark: accent(0.29, 0.06) },
	"accent-ink": {
		light: {
			...accent(0.505, 0.19),
			grounds: ACCENT_INK_GROUNDS,
		},
		dark: {
			...accent(0.72, 0.13),
			grounds: ACCENT_INK_GROUNDS,
		},
	},
	"accent-edge": { mix: "accent-ink", toward: "accent-soft", amount: 0.5 },
	"ok-edge": { mix: "ok", toward: "ok-soft", amount: 0.5 },
	"warn-edge": { mix: "warn", toward: "warn-soft", amount: 0.5 },
	"danger-edge": { mix: "danger", toward: "danger-soft", amount: 0.5 },
	ok: {
		light: { l: 0.49, c: 0.129, hue: 150 },
		dark: { l: 0.66, c: 0.17, hue: 150 },
	},
	"ok-soft": {
		light: { l: 0.965, c: 0.04, hue: 150 },
		dark: { l: 0.28, c: 0.05, hue: 150 },
	},
	warn: {
		light: { l: 0.48, c: 0.099, hue: 70 },
		dark: { l: 0.75, c: 0.15, hue: 80 },
	},
	"warn-soft": {
		light: { l: 0.965, c: 0.036, hue: 85 },
		dark: { l: 0.25, c: 0.035, hue: 75 },
	},
	danger: {
		light: DANGER_LIGHT,
		dark: {
			l: 0.71,
			c: 0.178,
			hue: 25,
		},
	},
	"danger-soft": {
		light: { l: 0.965, c: 0.016, hue: 20 },
		dark: { l: 0.25, c: 0.04, hue: 25 },
	},
	"neutral-soft": {
		light: neutral(0.92, 0.012),
		dark: neutral(0.33, 0.012),
	},
	...chipColors(),
	...chartColors(),
	...avatarColors(),
	"wash-hover": { veil: "ink-body", alpha: 0.05 },
	"wash-press": { veil: "ink-body", alpha: 0.08 },
	"wash-selected": { veil: "ink-body", alpha: 0.11 },
	"wash-selected-hover": { veil: "ink-body", alpha: 0.15 },
	skeleton: { veil: "ink-body", alpha: 0.09 },
	"fill-disabled": { veil: "ink-body", alpha: 0.06 },
	"fill-neutral": { veil: "ink-body", alpha: 0.08 },
	"fill-badge": { veil: "ink-meta", alpha: 0.1 },
	ring: { alias: "accent-ink" },
	"selected-outline": { alias: "accent-ink" },
	"edge-hover": { alias: "edge-strong" },
	"edge-error": { alias: "danger" },
	"ink-error": { alias: "danger" },
	"ink-disabled": { light: neutral(0.665, 0.01), dark: neutral(0.506, 0.01) },
	"act-accent": { alias: "accent" },
	"on-act-accent": { alias: "on-accent" },
	"act-accent-hover": { mix: "accent", toward: "black", amount: 0.12 },
	"act-accent-press": { mix: "accent", toward: "black", amount: 0.22 },
	"act-accent-pending": {
		mix: "accent",
		toward: { light: "on-accent", dark: "canvas" },
		amount: 0.3,
		grounds: pendingGrounds("on-act-accent"),
	},
	"act-danger": {
		light: DANGER_LIGHT,
		dark: {
			l: 0.5,
			c: 0.17,
			hue: 25,
			grounds: [{ on: "on-act-danger", ratio: 4.5 }],
		},
	},
	"on-act-danger": { light: WHITE, dark: WHITE },
	"act-danger-hover": { mix: "act-danger", toward: "black", amount: 0.12 },
	"act-danger-press": { mix: "act-danger", toward: "black", amount: 0.22 },
	"act-danger-pending": {
		mix: "act-danger",
		toward: { light: "on-act-danger", dark: "canvas" },
		amount: 0.3,
		grounds: pendingGrounds("on-act-danger"),
	},
	"switch-off": { alias: "edge-strong" },
	"switch-off-hover": { mix: "edge-strong", toward: "ink-body", amount: 0.15 },
	"toggle-on": { alias: "accent" },
	"toggle-on-hover": {
		mix: "accent",
		toward: { light: "black", dark: "on-accent" },
		amount: 0.12,
	},
	"switch-thumb": { alias: "on-accent" },
	"qr-tile": { light: WHITE, dark: WHITE },
	"qr-ink": { light: neutral(0.2, 0.008), dark: neutral(0.2, 0.008) },
};

export const CHART_SERIES = [
	"teal",
	"violet",
	"amber",
	"pink",
	"green",
	"red",
	"neutral",
] as const satisfies readonly ChipFamily[];

export const METER_NEAR = 0.9;

export const SHEET_DOCKED_BODY_SHARE = 0.4;

export function dockedBodyMax({
	region,
	pinned,
	floor,
	logFloor,
}: {
	region: number;
	pinned: number;
	floor: number;
	logFloor: number;
}): number {
	const space = region - pinned;
	const cap = Math.max(floor, SHEET_DOCKED_BODY_SHARE * region);
	return Math.max(
		0,
		Math.max(Math.min(floor, space), Math.min(cap, space - logFloor)),
	);
}

export const TYPE_ROLES = [
	"display",
	"figure",
	"title",
	"heading",
	"body",
	"meta",
	"caption",
	"code",
] as const;
export type TypeRole = (typeof TYPE_ROLES)[number];

export const TRACKED_ROLES = ["display", "title", "caption"] as const;
export type TrackedRole = (typeof TRACKED_ROLES)[number];

export type FontWeight = "regular" | "medium";

export const BODY_SIZE: Record<Density, number> = {
	desktop: 13,
	touch: 16,
};

export interface TypeRoleSpec {
	size: number;
	leading: number;
	weight: FontWeight;
	ink: "ink-body" | "ink-meta";
	family: FontRole;
	tabular: boolean;
}

export const TYPE_SCALE: Record<TypeRole, TypeRoleSpec> = {
	display: {
		size: 2.77,
		leading: 1.1,
		weight: "medium",
		ink: "ink-body",
		family: "sans",
		tabular: true,
	},
	figure: {
		size: 1.846,
		leading: 1.2,
		weight: "medium",
		ink: "ink-body",
		family: "sans",
		tabular: true,
	},
	title: {
		size: 1.5,
		leading: 1.3,
		weight: "medium",
		ink: "ink-body",
		family: "sans",
		tabular: false,
	},
	heading: {
		size: 1,
		leading: 1.5,
		weight: "medium",
		ink: "ink-body",
		family: "sans",
		tabular: false,
	},
	body: {
		size: 1,
		leading: 1.5,
		weight: "regular",
		ink: "ink-body",
		family: "sans",
		tabular: false,
	},
	meta: {
		size: 0.923,
		leading: 1.5,
		weight: "regular",
		ink: "ink-meta",
		family: "sans",
		tabular: false,
	},
	caption: {
		size: 0.923,
		leading: 1.5,
		weight: "regular",
		ink: "ink-meta",
		family: "sans",
		tabular: false,
	},
	code: {
		size: 0.923,
		leading: 1.5,
		weight: "regular",
		ink: "ink-body",
		family: "mono",
		tabular: false,
	},
};

export const LABEL_TRACKING = "0.07em";
export const LABEL_TRACKING_NAME = "label";

export const TYPE_TRACKING: Record<TrackedRole, string> = {
	display: "-0.02em",
	title: "-0.01em",
	caption: "0.01em",
};

export const STRONG_WEIGHT: FontWeight = "medium";

export const MONO_ADVANCE = 0.6;

export const SANS_ADVANCE = 0.6;

export const SPACE_BASE = 4;

export const SPACING_ROLES = [
	"gap",
	"badge",
	"pad",
	"stack",
	"section",
	"page",
] as const;
export type SpacingRole = (typeof SPACING_ROLES)[number];

export const SPACING_RATIO: Record<Density, Record<SpacingRole, number>> = {
	desktop: { gap: 1.5, badge: 1, pad: 3, stack: 4, section: 6, page: 6 },
	touch: { gap: 2, badge: 1, pad: 4, stack: 4, section: 6, page: 4 },
};

export const SIZES = [
	"control",
	"target",
	"row",
	"line-body",
	"hairline",
	"icon-meta",
	"icon",
	"icon-control",
	"dot",
	"figures",
	"measure",
] as const;
export type Size = (typeof SIZES)[number];

export const TARGET_PX: Record<Density, number> = {
	desktop: 28,
	touch: 44,
};

export const ICON_RATIO = 7 / 6;

export const RADIUS_ROLES = [
	"chip",
	"badge",
	"control",
	"row",
	"card",
	"popover",
	"sheet",
	"full",
] as const;
export type RadiusRole = (typeof RADIUS_ROLES)[number];

export const RADIUS_MAX = 12;

export function radiusPx(role: RadiusRole, radius: number): number {
	switch (role) {
		case "chip":
		case "control":
		case "row":
			return radius;
		case "badge":
			return Math.max(radius - 1, 0);
		case "card":
		case "popover":
		case "sheet":
			return radius + Math.ceil(radius / 3);
		case "full":
			return 9999;
	}
}

export const HAIRLINE_PX = 1;
export const RING_PX = 2;
export const RING_OFFSET_PX = 2;

export const ICON_STROKE = { line: 2, mark: 3.5 } as const;
export type IconStroke = keyof typeof ICON_STROKE;

export const MEASURES = ["measure-short"] as const;
export type Measure = (typeof MEASURES)[number];

export const MEASURE_CHARACTERS: Record<Measure, number> = {
	"measure-short": 20,
};

export const TEXT_MEASURE_CHARACTERS = 58;

export const PX_WIDTHS = [
	"popover",
	"toast",
	"dialog",
	"sheet",
	"sidebar",
	"list",
	"region-min",
	"reading",
	"auth",
	"empty",
	"node",
] as const;
export type PxWidth = (typeof PX_WIDTHS)[number];

export const WIDTH_VALUE: Record<PxWidth, number> = {
	popover: 60,
	toast: 90,
	dialog: 130,
	sheet: 160,
	sidebar: 55,
	list: 130,
	"region-min": 85,
	reading: 180,
	auth: 100,
	empty: 80,
	node: 60,
};

export const WIDTHS = [...MEASURES, ...PX_WIDTHS] as const;
export type Width = (typeof WIDTHS)[number];

export const BREAKPOINTS = ["tablet", "desktop"] as const;
export type Breakpoint = (typeof BREAKPOINTS)[number];

export const BREAKPOINT_PX: Record<Breakpoint, number> = {
	tablet: 768,
	desktop: 1024,
};

export const SHADOW_ELEVATIONS = ["float", "modal"] as const;
export type ShadowElevation = (typeof SHADOW_ELEVATIONS)[number];

export interface ShadowLayer {
	y: number;
	blur: number;
	alpha: number;
}

export const SHADOW_INK: Record<Mode, ColorValue> = {
	light: neutral(0.2, 0.01),
	dark: { l: 0, c: 0, hue: 0 },
};

export const FLAT_OUTLINE: Record<Mode, number> = { light: 0.16, dark: 0.6 };

export const SHADOW_LAYERS: Record<
	ShadowElevation,
	Record<Mode, readonly ShadowLayer[]>
> = {
	float: {
		light: [
			{ y: 1, blur: 2, alpha: 0.06 },
			{ y: 4, blur: 12, alpha: 0.08 },
		],
		dark: [
			{ y: 1, blur: 2, alpha: 0.4 },
			{ y: 4, blur: 12, alpha: 0.5 },
		],
	},
	modal: {
		light: [
			{ y: 2, blur: 4, alpha: 0.06 },
			{ y: 16, blur: 40, alpha: 0.14 },
		],
		dark: [
			{ y: 2, blur: 4, alpha: 0.4 },
			{ y: 16, blur: 40, alpha: 0.65 },
		],
	},
};

export const STACK_ORDER = ["sidebar", "sheet", "popover", "toasts"] as const;

export const DURATIONS = ["instant", "fast", "base", "slow"] as const;
export type Duration = (typeof DURATIONS)[number];

const MOTION_DEFAULTS = {
	instant: 100,
	fast: 150,
	base: 200,
	slow: 300,
	loop: 800,
	pulse: 1600,
	tick: 70,
	press: 0.97,
	lift: 1.02,
	waitDelay: 400,
	actDelay: 300,
} satisfies Record<MotionKnobName, number>;

export const DURATION_MS: Record<Duration, number> = {
	instant: MOTION_DEFAULTS.instant,
	fast: MOTION_DEFAULTS.fast,
	base: MOTION_DEFAULTS.base,
	slow: MOTION_DEFAULTS.slow,
};

export const LOOP_MS = MOTION_DEFAULTS.loop;

export const PULSE_MS = MOTION_DEFAULTS.pulse;

export const TOAST_MS = 5000;

export const TICK_MS = MOTION_DEFAULTS.tick;

export const PRESS_SCALE = MOTION_DEFAULTS.press;
export const LIFT_SCALE = MOTION_DEFAULTS.lift;

export const PULSE_LOW = 0.55;

export type MotionKnobName =
	| Duration
	| "loop"
	| "pulse"
	| "tick"
	| "press"
	| "lift"
	| "waitDelay"
	| "actDelay";

export interface MotionKnob {
	name: MotionKnobName;
	cssVar: string;
	default: number;
	unit: "ms" | "";
	min: number;
	max: number;
	step: number;
}

export const MOTION_KNOBS: readonly MotionKnob[] = [
	{
		name: "instant",
		cssVar: "--transition-duration-instant",
		default: MOTION_DEFAULTS.instant,
		unit: "ms",
		min: 50,
		max: 200,
		step: 10,
	},
	{
		name: "fast",
		cssVar: "--transition-duration-fast",
		default: MOTION_DEFAULTS.fast,
		unit: "ms",
		min: 100,
		max: 300,
		step: 10,
	},
	{
		name: "base",
		cssVar: "--transition-duration-base",
		default: MOTION_DEFAULTS.base,
		unit: "ms",
		min: 100,
		max: 400,
		step: 10,
	},
	{
		name: "slow",
		cssVar: "--transition-duration-slow",
		default: MOTION_DEFAULTS.slow,
		unit: "ms",
		min: 200,
		max: 600,
		step: 10,
	},
	{
		name: "loop",
		cssVar: "--transition-duration-loop",
		default: MOTION_DEFAULTS.loop,
		unit: "ms",
		min: 400,
		max: 2000,
		step: 50,
	},
	{
		name: "pulse",
		cssVar: "--pulse",
		default: MOTION_DEFAULTS.pulse,
		unit: "ms",
		min: 800,
		max: 4000,
		step: 100,
	},
	{
		name: "tick",
		cssVar: "--tick",
		default: MOTION_DEFAULTS.tick,
		unit: "ms",
		min: 30,
		max: 200,
		step: 10,
	},
	{
		name: "press",
		cssVar: "--scale-press",
		default: MOTION_DEFAULTS.press,
		unit: "",
		min: 0.9,
		max: 1,
		step: 0.01,
	},
	{
		name: "lift",
		cssVar: "--scale-lift",
		default: MOTION_DEFAULTS.lift,
		unit: "",
		min: 1,
		max: 1.1,
		step: 0.01,
	},
	{
		name: "waitDelay",
		cssVar: "--wait-delay",
		default: MOTION_DEFAULTS.waitDelay,
		unit: "ms",
		min: 0,
		max: 1000,
		step: 50,
	},
	{
		name: "actDelay",
		cssVar: "--act-delay",
		default: MOTION_DEFAULTS.actDelay,
		unit: "ms",
		min: 0,
		max: 1000,
		step: 50,
	},
];

export const MOVES = [
	"answer",
	"give",
	"toggle",
	"layer",
	"block",
	"flow",
	"value",
	"wait",
	"follow",
	"stream",
] as const;
export type Move = (typeof MOVES)[number];

export const LOADING_REGIONS = ["text", "figure", "id"] as const;
export type LoadingRegion = (typeof LOADING_REGIONS)[number];
export const LOADING_PAINTS = ["pulse", "scramble"] as const;
export type LoadingPaint = (typeof LOADING_PAINTS)[number];

export const EASINGS = ["out", "in", "in-out"] as const;
export type Easing = (typeof EASINGS)[number];

export const EASING: Record<Easing, readonly [number, number, number, number]> =
	{
		out: [0.16, 1, 0.3, 1],
		in: [0.7, 0, 0.84, 0],
		"in-out": [0.65, 0, 0.35, 1],
	};

export const ZEROED_NAMESPACES = [
	"--color-*",
	"--radius-*",
	"--text-*",
	"--leading-*",
	"--tracking-*",
	"--shadow-*",
	"--font-*",
	"--container-*",
	"--breakpoint-*",
	"--transition-duration-*",
	"--ease-*",
] as const;

export const FONT_FALLBACKS: Record<FontRole, string> = {
	sans: "ui-sans-serif, system-ui, sans-serif",
	mono: 'ui-monospace, "SFMono-Regular", Menlo, monospace',
};

const FALLBACK_SUFFIX = " Fallback";

export function fallbackFace(family: string): string {
	return `${family}${FALLBACK_SUFFIX}`;
}

export const TONES = [
	"active",
	"running",
	"waiting",
	"done",
	"attention",
	"failed",
	"idle",
] as const;
export type Tone = (typeof TONES)[number];

export const WORD_KEYS = [
	...TONES,
	"recommended",
	"copy",
	"copied",
	"download",
	"back",
	"soFar",
	"noReading",
	"close",
	"cancel",
	"dismiss",
	"more",
	"send",
	"sendKeys",
	"sendKeysApple",
	"stop",
	"attach",
	"search",
	"checking",
	"retry",
	"add",
	"remove",
	"save",
	"details",
	"places",
	"breadcrumb",
	"morePlaces",
	"hideSidebar",
	"showSidebar",
	"notifications",
	"code",
	"added",
	"removed",
	"sort",
	"message",
	"copyFailed",
	"downloadFailed",
	"latest",
	"missing",
	"readFailed",
	"readEmpty",
	"readStale",
	"readPaused",
	"showMore",
	"moreFailed",
	"pager",
	"previousPage",
	"nextPage",
	"replyStopped",
	"actFailed",
	"actUnknown",
	"actChanged",
	"actHeld",
	"check",
	"editConflict",
	"takeLatest",
	"keepEdit",
	"choicesWaiting",
	"choicesFailed",
	"noChoices",
	"savedSecret",
	"retypeSecret",
	"actApplied",
	"attendAnswer",
	"actDecision",
	"confirmUnshown",
	"chooseFile",
	"choose",
	"replace",
	"removeSecret",
	"typeValue",
	"pickValue",
	"locked",
	"photos",
	"files",
	"changed",
	"unchanged",
	"stale",
	"chooseAll",
	"chooseNone",
	"columns",
	"reset",
	"noMatches",
	"noOptions",
	"imageFiles",
	"audioFiles",
	"videoFiles",
	"textFiles",
	"expand",
	"collapse",
	"zoomIn",
	"zoomOut",
	"fit",
	"arrange",
	"off",
	"on",
	"notFound",
	"nowhere",
	"updateRequired",
	"updateFromStore",
	"update",
	"discardEdit",
	"keepEditing",
	"discard",
	"editUnsaved",
	"filters",
	"clearFilters",
	"tabs",
	"scope",
	"open",
	"none",
	"optional",
	"required",
	"badFormat",
	"wholeNumber",
	"denied",
	"linesUnshown",
	"previous",
	"next",
	"player",
	"play",
	"pause",
	"mute",
	"unmute",
	"volume",
	"seek",
	"playFailed",
	"pickFailed",
	"actions",
	"moveUp",
	"moveDown",
	"moveFirst",
	"moveLast",
] as const;
export type WordKey = (typeof WORD_KEYS)[number];

export const COUNTED_WORD_KEYS = [
	"earlierLines",
	"unshownLines",
	"dragged",
] as const;
export type CountedWordKey = (typeof COUNTED_WORD_KEYS)[number];

export interface CountedWord {
	one: string;
	other: string;
}

export const BLANK_WORDS = {
	wrongType: ["name", "types"],
	stepOf: ["at", "of"],
	chosen: ["count"],
	chosenNoun: ["count", "noun"],
	chosenOf: ["count", "of"],
	chosenNounOf: ["count", "of", "noun"],
	chosenApplied: ["members"],
	chosenUntouched: ["members"],
	chosenUnknown: ["members"],
	countOver: ["max"],
	missingNoun: ["noun"],
	badLine: ["at"],
	fewestCharacters: ["min"],
	mostCharacters: ["max"],
	leastNumber: ["min"],
	mostNumber: ["max"],
	moreThan: ["min"],
	lessThan: ["max"],
	giveField: ["label"],
	pickField: ["label"],
	checkField: ["label"],
	attendAnswers: ["count"],
} as const satisfies Record<string, readonly string[]>;
export type BlankWordKey = keyof typeof BLANK_WORDS;
export const BLANK_WORD_KEYS = Object.keys(BLANK_WORDS) as BlankWordKey[];

export type Words = Record<WordKey, string> &
	Record<CountedWordKey, CountedWord> &
	Record<BlankWordKey, string>;

export const ENGLISH: Words = {
	active: "Active",
	running: "Running",
	waiting: "Waiting",
	done: "Done",
	attention: "Attention",
	failed: "Failed",
	idle: "Idle",
	recommended: "Recommended",
	copy: "Copy",
	copied: "Copied",
	download: "Download",
	back: "Back",
	soFar: "so far",
	noReading: "no reading",
	close: "Close",
	cancel: "Cancel",
	dismiss: "Dismiss",
	more: "More",
	send: "Send",
	sendKeys: "Ctrl+Enter",
	sendKeysApple: "⌘ Enter",
	stop: "Stop",
	attach: "Attach",
	search: "Search",
	checking: "Checking the code",
	retry: "Retry",
	add: "Add",
	remove: "Remove",
	save: "Save",
	details: "Details",
	places: "Places",
	breadcrumb: "Breadcrumb",
	morePlaces: "More places",
	hideSidebar: "Hide sidebar",
	showSidebar: "Show sidebar",
	notifications: "Notifications",
	code: "Code",
	added: "Added",
	removed: "Removed",
	sort: "Sort",
	message: "Message",
	copyFailed: "Couldn't copy",
	downloadFailed: "Couldn't download",
	latest: "Latest",
	missing: "Couldn't find this.",
	readFailed: "This didn't load.",
	readEmpty: "Nothing here yet.",
	readStale: "Couldn't refresh.",
	readPaused: "Waiting for a connection.",
	showMore: "Show more",
	moreFailed: "Couldn't load more.",
	pager: "Pages",
	previousPage: "Previous page",
	nextPage: "Next page",
	replyStopped: "The reply stopped.",
	actFailed: "That didn't go through.",
	actUnknown: "This may have gone through. Check before trying again.",
	actHeld:
		"An earlier change may have gone through. This waits until that is known.",
	actChanged: "This changed before it ran, so nothing was done.",
	check: "Check",
	editConflict: "This changed while you were editing it.",
	takeLatest: "Use the latest",
	keepEdit: "Keep my edits",
	choicesWaiting: "Wait for the choices to load.",
	choicesFailed: "The choices didn't load.",
	noChoices: "There is nothing to choose.",
	savedSecret: "Saved",
	retypeSecret: "Type it again to send it.",
	actApplied: "Done, but the result couldn't be shown. Refresh to see it.",
	actDecision: "This needs a decision before it can go ahead.",
	confirmUnshown:
		"This needs a confirmation that can't be shown here, so nothing was done.",
	chooseFile: "Choose file",
	choose: "Choose",
	replace: "Replace",
	removeSecret: "A removed value can't be read back.",
	typeValue: "Type a value",
	pickValue: "Pick a field",
	locked: "Locked",
	photos: "Photos",
	files: "Files",
	changed: "Changed",
	unchanged: "Unchanged",
	stale: "Stale",
	chooseAll: "Select all",
	chooseNone: "Deselect all",
	columns: "Columns",
	reset: "Reset",
	noMatches: "No matches",
	noOptions: "Nothing to choose yet.",
	imageFiles: "Images",
	audioFiles: "Audio",
	videoFiles: "Video",
	textFiles: "Text files",
	expand: "Expand",
	collapse: "Collapse",
	zoomIn: "Zoom in",
	zoomOut: "Zoom out",
	fit: "Fit",
	arrange: "Arrange",
	off: "Off",
	on: "On",
	notFound: "Not found",
	nowhere: "Nothing is at this address.",
	updateRequired: "Update required",
	updateFromStore: "Update the app from the store to keep using it.",
	update: "Update",
	discardEdit: "Discard your edit?",
	keepEditing: "Keep editing",
	discard: "Discard",
	editUnsaved: "What you changed here is not saved.",
	filters: "Filters",
	clearFilters: "Clear filters",
	tabs: "Sections",
	scope: "Scope",
	open: "Open",
	none: "None",
	optional: "Optional",
	required: "Required",
	badFormat: "This isn't in the form this field takes.",
	wholeNumber: "Use a whole number.",
	denied: "You can't do this.",
	linesUnshown: "Lines not shown",
	previous: "Previous",
	next: "Next",
	player: "Player",
	play: "Play",
	pause: "Pause",
	mute: "Mute",
	unmute: "Unmute",
	volume: "Volume",
	seek: "Seek",
	playFailed: "Couldn't play this.",
	pickFailed: "Couldn't pick a file.",
	actions: "Actions",
	moveUp: "Move up",
	moveDown: "Move down",
	moveFirst: "Move to top",
	moveLast: "Move to bottom",
	dragged: { one: "{count} item", other: "{count} items" },
	earlierLines: {
		one: "Show {count} earlier line",
		other: "Show {count} earlier lines",
	},
	unshownLines: {
		one: "{count} line not shown",
		other: "{count} lines not shown",
	},
	wrongType: "{name} isn't one of {types}",
	stepOf: "Step {at} of {of}",
	chosen: "{count} chosen",
	chosenNoun: "{count} {noun} chosen",
	chosenOf: "{count} of {of} chosen",
	chosenNounOf: "{count} of {of} {noun} chosen",
	chosenApplied: "Done for {members}.",
	chosenUntouched: "Left as they were: {members}.",
	chosenUnknown:
		"May have changed, so check them before acting again: {members}.",
	countOver: "{max}+",
	missingNoun: "Couldn't find this {noun}.",
	badLine: "Line {at} isn't a value this list takes.",
	fewestCharacters: "Use at least {min} characters.",
	mostCharacters: "Use at most {max} characters.",
	leastNumber: "Use {min} or more.",
	mostNumber: "Use {max} or less.",
	moreThan: "Use more than {min}.",
	lessThan: "Use less than {max}.",
	giveField: "Give the {label}.",
	pickField: "Pick the {label}.",
	checkField: "Check the {label}.",
	attendAnswer: "1 answer needs attention.",
	attendAnswers: "{count} answers need attention.",
};

export function filled(word: string, values: Record<string, string>): string {
	return word.replace(/\{(\w+)\}/g, (blank, name: string) =>
		Object.hasOwn(values, name) ? (values[name] ?? blank) : blank,
	);
}

const TAB_COUNT_MAX = 99;

export function tabCount(words: Words, count: number): string {
	return count > TAB_COUNT_MAX
		? filled(words.countOver, { max: String(TAB_COUNT_MAX) })
		: String(count);
}

export function named(word: string, name: string | undefined): string {
	return name === undefined ? word : `${word} ${name}`;
}

export function counted(word: CountedWord, count: number): string {
	return (count === 1 ? word.one : word.other).replace(
		"{count}",
		String(count),
	);
}
