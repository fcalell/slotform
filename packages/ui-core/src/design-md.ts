// The contract as a DESIGN.md, a pure function of a resolved theme: docs/architecture/ui-core/roster.md, "DESIGN.md".
import type { ResolvedTheme } from "./derive.ts";
import { roomUnitFor, rootTokens } from "./emit.ts";
import {
	actsStackedMax,
	contextWhole,
	definitionsOneRow,
	rowOneLine,
	rulesOneRow,
	trailWhole,
} from "./overflow.ts";
import { rosterEntries } from "./roster.ts";
import { leadingOf, sizeOf, sizePx, spacingOf } from "./scales.ts";
import {
	AVATAR_STEPS,
	BLANK_WORD_KEYS,
	BODY_SIZE,
	BREAKPOINTS,
	CHART_SERIES,
	COLOR_NAMES,
	COUNTED_WORD_KEYS,
	DURATIONS,
	EASINGS,
	type FontWeight,
	HAIRLINE_PX,
	ICON_STROKE,
	LABEL,
	LABEL_TRACKING,
	LABEL_TRACKING_NAME,
	MEASURES,
	METER_NEAR,
	MODES,
	MOTION_KNOBS,
	MOVES,
	type Mode,
	type Move,
	PX_WIDTHS,
	RADIUS_ROLES,
	RAISED_GROUNDS,
	RING_OFFSET_PX,
	RING_PX,
	ROOM_CANVAS,
	ROOM_TYPE_SIZE,
	radiusPx,
	SHADOW_ELEVATIONS,
	SHEET_DOCKED_BODY_SHARE,
	SIZES,
	SOFT_GROUNDS,
	SPACE_BASE,
	SPACING_ROLES,
	STACK_ORDER,
	STRONG_WEIGHT,
	TEXT_MEASURE_CHARACTERS,
	TRACKED_ROLES,
	TYPE_ROLES,
	TYPE_SCALE,
	type TypeRole,
	WIDTH_VALUE,
} from "./tokens.ts";
import * as variants from "./variants.ts";
import {
	classes,
	DOCKED_FLOOR_ROWS,
	DOCKED_LOG_FLOOR_ROWS,
	MATRIX_GROUPS,
	type MatrixGroup,
} from "./variants.ts";

const WEIGHT: Record<FontWeight, number> = {
	regular: 400,
	medium: 500,
};

// What each color role is for, by use. A family's three and an avatar's two
// share a line.
const COLOR_USE: Record<string, string> = {
	canvas: "the page",
	surface: "a card, a field, a row",
	group: "a filled tile, a chip ground",
	band: "a list's group band and a section band",
	raised: "a popover, a dialog, a sheet, a toast",
	edge: `the hairline over canvas and surface; on a raised ground (${RAISED_GROUNDS.map(code).join(", ")}) the container re-points it to \`edge-raised\`, on a soft ground (${SOFT_GROUNDS.map(code).join(", ")}) to \`edge-strong\`, so a part never picks between them`,
	"edge-raised": "the hairline inside a group and on a lifted layer",
	"edge-strong": "a control's boundary, at 3:1, held on every soft ground",
	grid: "the canvas's dot grid, at 1.5:1 on `canvas`",
	scrim: "the veil behind a dialog or a sheet",
	"ink-body": "the primary line of anything",
	"ink-meta":
		"a secondary line, a count, an absent or optional word, a placeholder, a table header: text at 4.5:1 on `canvas`, `surface`, `group` and a selected row",
	"ink-mark":
		"a mark that is no word (a separator, a chevron): 3:1 on `canvas`, `surface`, `group` and a selected row",
	accent: "the filled act",
	"on-accent": "text on `accent`",
	"accent-soft": "a tinted tile",
	"accent-ink": "a link, the focus ring, a selection outline",
	"accent-edge": "an `active` or `running` state pill's outline",
	ok: "the `done` mark, an added line's ink",
	"ok-soft": "the ground under an `ok` mark, an added line",
	"ok-edge": "a `done` state pill's outline",
	warn: "a caution's ink: a banner's glyph and act, a change mark",
	"warn-soft": "the ground under a `warn` mark",
	"warn-edge": "an `attention` state pill's outline",
	danger:
		"the `failed` mark, a destructive act's label, an error ring, the filled destructive act",
	"danger-soft": "the ground under a `danger` mark, a removed line",
	"danger-edge": "a `failed` state pill's outline",
	"neutral-soft":
		"the ground of a `waiting` or `idle` state pill, opaque, apart from a disabled act's fill and from an outlined pill's sheet",
	chip: "a `Chip`'s family: the mark (a dot, an attention status), the soft ground, the ink on the soft",
	chart:
		"a chart series' fill: the chip hue, quieter, at 3:1 on `surface` and `group`",
	avatar: "an `Avatar`'s fill and the initial on it, one step per name",
	"wash-hover": "a transparent part under the pointer",
	"wash-press": "a transparent part pressed",
	"wash-selected": "a selected row or chip",
	"wash-selected-hover": "a selected row under the pointer",
	skeleton: "a loading bar",
	"fill-disabled": "a disabled act's or chip's box",
	"fill-neutral": "a resting neutral ground: a grey chip, a message bubble",
	"fill-badge":
		"a badge's soft ground: the meta ink at a tenth, the words in the meta ink at 4.5:1 on it",
	ring: "the focus ring",
	"selected-outline": "a selected tile's outline",
	"edge-hover": "a field's boundary under the pointer",
	"edge-error": "a field's boundary in error",
	"ink-error": "an error message",
	"ink-disabled": "a disabled part's label, about 3:1, which WCAG exempts",
	"act-accent":
		"the primary act's fill; `-hover`, `-press` and `-pending` its states",
	"on-act-accent": "the primary act's label",
	"act-danger":
		"a confirm's destructive act's fill; `-hover`, `-press` and `-pending` its states",
	"on-act-danger": "the filled destructive act's label",
	"switch-off": "a switch's track off; `-hover` under the pointer",
	"toggle-on":
		"a toggle on: a switch's track, a checked box, a slider's fill; `-hover` under the pointer",
	"switch-thumb": "a switch's knob",
	"qr-tile": "a QR code's tile, light in both modes",
	"qr-ink": "a QR code's modules, dark in both modes",
};

const TYPE_USE: Record<TypeRole, string> = {
	display: "a display number, one per screen, in tabular figures",
	figure: "a count's number in a strip of them, in tabular figures",
	title: "a page's or a record's name, once per page or record",
	heading: "a section's or a card's name, never inside a row",
	body: "the primary line of anything: prose, a row, a field, a menu item",
	meta: "a secondary line, a description, a table header at 500",
	caption:
		"text inside a small component (a chip, a key hint), never a sentence",
	code: "what a machine reads",
};

const SPACING_USE: Record<(typeof SPACING_ROLES)[number], string> = {
	gap: "between the siblings of a row (glyph and label, label and value, act and act) and above and below a row's line",
	badge: "between the badges of a facts line, across and down",
	pad: "a box's inset: a control's inline padding, a sheet, a card, a popover",
	stack:
		"between the parts of one block: the fields of a form, a title block and its list",
	section: "between the blocks of a page",
	page: "the page inset",
};

const SIZE_USE: Record<(typeof SIZES)[number], string> = {
	control:
		"a button, a field, a segmented control: one body line and a gap above and below it, never under the target",
	target:
		"the least hit area of any interactive part, the one size declared per density",
	row: "a one-line list row or table row, the floor of its height (`min-h-row`): the control's measure",
	"line-body":
		"one body line's box: the unit a text box's floor or cap counts in (a text area's three, a message input's eight, an image's twenty)",
	hairline:
		"a border's width, and the unit a thin mark counts in (a track's two, the current bar's three)",
	"icon-meta":
		"an icon beside meta or caption text, a switch's knob, a slider's thumb",
	icon: "an icon beside body text, a spinner",
	"icon-control":
		"an icon inside a control, a checkbox's box, a switch's height",
	dot: "a status or chip mark",
	figures:
		"four tabular figures at the code size: a diff's number columns, a file row's count lanes",
	measure: `the width of running text: ${TEXT_MEASURE_CHARACTERS} characters at the sans face's figure advance of the body size, one width for every role of text`,
};

const RADIUS_USE: Record<(typeof RADIUS_ROLES)[number], string> = {
	chip: "an outlined chip, a skeleton bar, a checkbox",
	badge: "a badge, a fact's soft box in a line of text",
	control: "a button, a field, a segmented control",
	row: "a menu item, a highlighted row",
	card: "a card, a toast",
	popover: "a popover, a menu",
	sheet: "a sheet's leading corners, a centred sheet",
	full: "a dot, an avatar, a switch, a spinner, a slider's track and thumb, a ring mark, a remove act's hit",
};

const DURATION_USE: Record<(typeof DURATIONS)[number], string> = {
	instant: "press feedback",
	fast: "the switch thumb",
	base: "a popover, a menu or a toast entering",
	slow: "a sheet or a dialog moving in",
};

const EASING_USE: Record<(typeof EASINGS)[number], string> = {
	out: "what enters or answers a touch",
	in: "what leaves",
	"in-out": "what moves between two places",
};

const MOVE_USE: Record<Move, string> = {
	answer: "a state's look eases in: hover, selected, disabled, open, error",
	give: "a filled control scales to the press under the finger",
	toggle: "a control's own value moves: a thumb, a mark, a ground",
	layer: "what stands over the page enters and leaves",
	block:
		"a block that arrives on its own fades in and pushes what follows at once",
	flow: "a flow line appears in flow, fading in and pushing what follows",
	value: "a measured value changes while shown: a fill, a figure, a mark",
	wait: "a read that lasts shows it: the delay, the pulse, the spinner",
	follow: "a gesture carries what it holds 1:1, and only its release eases",
	stream: "text that arrives as it is written appears as it lands",
};

const COLOR_SET: ReadonlySet<string> = new Set(COLOR_NAMES);
const RADII: ReadonlySet<string> = new Set(RADIUS_ROLES);
const ROLES: ReadonlySet<string> = new Set(TYPE_ROLES);
const SPACES: ReadonlySet<string> = new Set([...SPACING_ROLES, ...SIZES]);

// A color's token name: the light value bare, the dark value suffixed, so a
// component's light entry and its `-dark` twin each name one.
function colorName(token: string, mode: Mode): string {
	return mode === "dark" ? `${token}-dark` : token;
}

function kebab(name: string): string {
	return name.toLowerCase().replace(/_/g, "-");
}

// The component sub-tokens a class list carries. Classes the format has no
// property for (borders, weights, gaps, side paddings) stay in the matrices.
function subTokens(
	list: readonly string[],
	mode: Mode,
): Record<string, string> {
	const out: Record<string, string> = {};
	for (const name of list) {
		const [, prefix, rest] =
			/^(bg|text|rounded|p|h|w|min-h|min-w|size)-(.+)$/.exec(name) ?? [
				undefined,
				undefined,
				undefined,
			];
		if (prefix === undefined || rest === undefined) continue;
		if (prefix === "bg" && COLOR_SET.has(rest)) {
			out.backgroundColor = `{colors.${colorName(rest, mode)}}`;
		} else if (prefix === "text" && COLOR_SET.has(rest)) {
			out.textColor = `{colors.${colorName(rest, mode)}}`;
		} else if (prefix === "text" && ROLES.has(rest)) {
			out.typography = `{typography.${rest}}`;
		} else if (prefix === "rounded" && RADII.has(rest)) {
			out.rounded = `{rounded.${rest}}`;
		} else if (prefix === "p" && SPACES.has(rest)) {
			out.padding = `{spacing.${rest}}`;
		} else if (
			(prefix === "h" || prefix === "min-h" || prefix === "size") &&
			SPACES.has(rest)
		) {
			out.height = `{spacing.${rest}}`;
		}
		if (
			(prefix === "w" || prefix === "min-w" || prefix === "size") &&
			SPACES.has(rest)
		) {
			out.width = `{spacing.${rest}}`;
		}
	}
	return out;
}

// A matrix group's label layer over the same axes (`AVATAR_LABEL` under
// `AVATAR`) is one element with it, so the two render as one entry.
function layeredGroups(): MatrixGroup[][] {
	const groups: MatrixGroup[][] = [];
	for (const matrix of MATRIX_GROUPS) {
		const axes = JSON.stringify(matrix.axes);
		const group = groups.find(
			([head]) =>
				head !== undefined &&
				matrix.name === `${head.name}_LABEL` &&
				JSON.stringify(head.axes) === axes,
		);
		if (group) group.push(matrix);
		else groups.push([matrix]);
	}
	return groups;
}

// Every class set as a class list: each axis value of each layered group, then
// each single class set beside the matrices.
function classSets(): Array<[string, string[]]> {
	const out: Array<[string, string[]]> = [];
	for (const group of layeredGroups()) {
		const [head] = group;
		if (!head) continue;
		for (const [axis, values] of Object.entries(head.axes)) {
			for (const value of values) {
				const list = group.flatMap((matrix) =>
					classes(matrix.cva({ [axis]: value })),
				);
				out.push([`${kebab(head.name)}-${value}`, list]);
			}
		}
	}
	for (const [name, value] of Object.entries(variants)) {
		if (typeof value === "string" && /^[A-Z_]+$/.test(name)) {
			out.push([kebab(name), classes(value)]);
		}
	}
	return out;
}

function components(): Array<[string, Record<string, string>]> {
	const out: Array<[string, Record<string, string>]> = [];
	const seen = new Set<string>();
	for (const [name, list] of classSets()) {
		for (const mode of MODES) {
			const tokens = subTokens(list, mode);
			const perMode = Object.values(tokens).some((ref) =>
				ref.endsWith("-dark}"),
			);
			if (Object.keys(tokens).length === 0) continue;
			if (mode === "dark" && !perMode) continue;
			const key = mode === "dark" ? `${name}-dark` : name;
			if (seen.has(key)) throw new Error(`[${LABEL}] ${key} is emitted twice`);
			seen.add(key);
			out.push([key, tokens]);
		}
	}
	return out;
}

// YAML's double-quoted scalar is JSON's string syntax.
const q = JSON.stringify;

// The front matter carries the desktop set, the default on the web; the
// touch set is the body's table.
function frontMatter(resolved: ResolvedTheme): string[] {
	const lines = [
		"---",
		"version: alpha",
		`name: ${q("slotform")}`,
		`description: ${q("The design contract both Slotform UI plugins render: the approved token sheet behind six knobs, the platform-invariant matrices, and the component roster.")}`,
		"colors:",
		`  primary: ${q("{colors.accent}")}`,
	];
	for (const mode of MODES) {
		for (const name of COLOR_NAMES) {
			lines.push(
				`  ${colorName(name, mode)}: ${q(resolved.colors[mode][name])}`,
			);
		}
	}
	lines.push("typography:");
	for (const role of TYPE_ROLES) {
		const spec = TYPE_SCALE[role];
		const { size, leading } = resolved.type.desktop[role];
		lines.push(`  ${role}:`);
		lines.push(`    fontFamily: ${q(resolved.fonts[spec.family])}`);
		lines.push(`    fontSize: ${q(size)}`);
		lines.push(`    fontWeight: ${WEIGHT[spec.weight]}`);
		lines.push(`    lineHeight: ${q(leading)}`);
		const tracked = TRACKED_ROLES.find((name) => name === role);
		if (tracked)
			lines.push(`    letterSpacing: ${q(resolved.tracking[tracked])}`);
	}
	lines.push("rounded:");
	for (const role of RADIUS_ROLES) {
		lines.push(`  ${role}: ${q(resolved.radii[role])}`);
	}
	lines.push("spacing:");
	for (const role of SPACING_ROLES) {
		lines.push(`  ${role}: ${q(resolved.spacing.desktop[role])}`);
	}
	for (const size of SIZES) {
		lines.push(`  ${size}: ${q(resolved.sizes.desktop[size])}`);
	}
	lines.push("components:");
	for (const [name, tokens] of components()) {
		lines.push(`  ${name}:`);
		for (const [property, ref] of Object.entries(tokens)) {
			lines.push(`    ${property}: ${q(ref)}`);
		}
	}
	lines.push("---");
	return lines;
}

function table(head: string[], rows: string[][]): string[] {
	return [
		`| ${head.join(" | ")} |`,
		`| ${head.map(() => "---").join(" | ")} |`,
		...rows.map((row) => `| ${row.join(" | ")} |`),
	];
}

function code(value: string): string {
	return `\`${value}\``;
}

function useOf(name: string): string {
	const base = name
		.replace(/^(chip)-[a-z]+(-soft|-ink)?$/, "$1")
		.replace(/^(chart)-[a-z]+$/, "$1")
		.replace(/^(avatar)-\d(-ink)?$/, "$1")
		.replace(
			/^(act-accent|act-danger|switch-off|toggle-on)-(hover|press|pending)$/,
			"$1",
		);
	const use = COLOR_USE[base];
	if (use === undefined) throw new Error(`[${LABEL}] ${name} has no use`);
	return use;
}

function body(resolved: ResolvedTheme): string[] {
	const { knobs, motion } = resolved;
	const tvUnit = roomUnitFor(1920, 1080);
	return [
		"# slotform",
		"",
		"Emitted from `@slotform/ui-core` by `pnpm --filter @slotform/ui-core design-md`. Never edit it by hand: change the contract and emit again.",
		"",
		"## Overview",
		"",
		"One closed token contract, the approved foundations sheet, drawn by two UI plugins: `react-ui` on the web and `native-ui` on React Native. A product sets six knobs, never a token; a component renders its matrix class sets and takes no class or style. Every color has a light and a dark value: the front matter names the light one bare and the dark one with a `-dark` suffix, and each component entry that names a color has a `-dark` twin. `primary` is `accent`, the primary act's fill.",
		"",
		...table(
			["Knob", "Value"],
			[
				["hue.accent", String(knobs.hue.accent)],
				["hue.cast", `${knobs.hue.cast}, the accent's hue unless set`],
				[
					"radius",
					`${knobs.radius} px on a control, ${radiusPx("card", knobs.radius)} px on a layer`,
				],
				[
					"fonts",
					`sans ${code(knobs.fonts.sans)}, mono ${code(knobs.fonts.mono)}`,
				],
				[
					"size",
					`${knobs.size} px desktop body; every type size, space and size is a formula over the body`,
				],
				["defaultMode", resolved.defaultMode ?? "the system preference"],
			],
		),
		"",
		"## Colors",
		"",
		`Colors are OKLCH, named by the place they draw. Neutrals cast on one hue at a fixed chroma per role (the cast knob moves the hue, never the chroma, so no contrast moves), one accent hue (its chroma is held inside sRGB at any hue), three status hues, six hued chip families and a neutral one (\`fill-neutral\` under \`ink-body\`, no mark), ${CHART_SERIES.length} chart fills (the chip hues and a grey), ${AVATAR_STEPS.length} avatar steps. A wash is the body ink at an alpha, so it sits on any surface as one more step.`,
		"",
		...table(
			["Role", "Light", "Dark", "Draws"],
			COLOR_NAMES.map((name) => [
				code(name),
				code(resolved.colors.light[name]),
				code(resolved.colors.dark[name]),
				useOf(name),
			]),
		),
		"",
		"Status colors: `active` is `accent-ink`, `running` is `accent-ink` drawn as a spinner in the dot's place, `waiting` and `idle` are `ink-meta`, `done` is `ok`, `attention` is `chip-amber`, `failed` is `danger`.",
		"",
		`A chart's series take the chart fills in order: ${CHART_SERIES.map((hue) => code(`chart-${hue}`)).join(", ")}; one series takes the first, and the last is the grey. A meter at or above ${METER_NEAR} of its max is near, and above its max is over.`,
		"",
		"## Typography",
		"",
		`${TYPE_ROLES.length} roles, named by place. Two rules decide the role: size follows structure, never emphasis (the primary line of anything is \`body\`, a secondary line is \`meta\`, emphasis inside a line is weight ${WEIGHT[STRONG_WEIGHT]}, never a size change); and a size role names a place once (the Place column below). There is no label role: a field label and a row's leading cell are \`body\` at ${WEIGHT[STRONG_WEIGHT]}, a table header is \`meta\` at ${WEIGHT[STRONG_WEIGHT]}. The scale moves with density (desktop body ${BODY_SIZE.desktop}, touch body ${BODY_SIZE.touch}, room body ${BODY_SIZE.room} canvas units); nothing else moves it, except that in the room \`display\` stands ${ROOM_TYPE_SIZE.display} times the body (a glanceable figure, not a stat inside a page).`,
		"",
		...table(
			["Role", "Desktop", "Touch", "Room", "Weight", "Ink", "Place"],
			TYPE_ROLES.map((role) => [
				code(role),
				`${resolved.type.desktop[role].size} / ${resolved.type.desktop[role].leading}`,
				`${resolved.type.touch[role].size} / ${resolved.type.touch[role].leading}`,
				`${sizeOf("room", role)} / ${leadingOf("room", role)}`,
				String(WEIGHT[TYPE_SCALE[role].weight]),
				code(TYPE_SCALE[role].ink),
				TYPE_USE[role],
			]),
		),
		"",
		`Tracking: ${TRACKED_ROLES.map((role) => `${code(role)} ${resolved.tracking[role]}`).join(", ")}, and ${code(LABEL_TRACKING_NAME)} ${LABEL_TRACKING} for a section's uppercase label; the rest 0. \`sans\` is ${code(resolved.fonts.sans)}; \`mono\` is ${code(resolved.fonts.mono)}. Each named family is followed by its metric fallback face. Running text wraps at \`measure\`, ${TEXT_MEASURE_CHARACTERS} characters at the sans face's figure advance of the body size, rounded up: ${resolved.sizes.desktop.measure} on the desktop, ${resolved.sizes.touch.measure} on touch, one width for every role of text (so a consumer face with a wider "0" overflows it).`,
		"",
		"## Layout",
		"",
		`Spacing roles are multiples of a ${SPACE_BASE} px base at the default \`size\`, picked per density, named by what they separate:`,
		"",
		...table(
			["Role", "Desktop", "Touch", "Room", "Separates"],
			SPACING_ROLES.map((role) => [
				code(role),
				resolved.spacing.desktop[role],
				resolved.spacing.touch[role],
				String(spacingOf("room", role)),
				SPACING_USE[role],
			]),
		),
		"",
		`Sizes are heights and squares in the same namespace, every one a formula over the body size but the target, which is declared per density; a component's own measure is a multiple of one of them in its recipe (a text area's three body lines), never a size of its own. Density is a theme and never a knob: the web draws the desktop set where the primary pointer is fine and the viewport is at least \`tablet\` wide (${resolved.breakpoints.tablet}) and the touch set everywhere else, native draws the touch set, and a \`data-density\` attribute on the web root pins either (the supported answer for a desktop window narrower than \`tablet\`, a browser extension popup: \`data-density="desktop"\` on the root, on a page that does not use the Shell). A molecule whose structure follows density (an action bar at natural width on the desktop, full width on touch) reads it through the web's \`touch:\` variant, the same rule (a \`data-density="touch"\` pin, or no \`desktop\` pin where the pointer is not fine or the viewport is narrower than \`tablet\`); native is the touch set, so its molecules draw the touch structure with no variant. The room is the one set a screen declares (\`Panes\`'s \`distance\`), since no query detects how far a screen is read from: the touch set drawn on a ${ROOM_CANVAS.width} × ${ROOM_CANVAS.height} canvas, so the Room columns are canvas units, each multiplied by the room unit \`u = max(1px, min(100vw / ${ROOM_CANVAS.width}, 100dvh / ${ROOM_CANVAS.height}))\` (native computes it from the window's size), ${tvUnit} px at 1920 × 1080. The room's \`page\` is ${spacingOf("room", "page")} all round (the ten-foot safe area), its radii, fixed widths, hairline and ring scale by \`u\` too, and its structure is the touch one (\`touch:\` matches inside it). A room page holds one column and never splits, because breakpoints stay px while its widths scale, and it holds no menu, picker or sheet, whose layers open outside it. It keeps the app's mode, and a screen read from across a room runs dark. Two limits: \`vw\` sizes ignore browser zoom, and a scaled size is fractional, outside the even-pixel rule. Every touch target is at least ${resolved.sizes.touch.target}; on the desktop every interactive part keeps a ${resolved.sizes.desktop.target} hit area whatever it draws.`,
		"",
		...table(
			["Size", "Desktop", "Touch", "Room", "Is"],
			SIZES.map((size) => [
				code(size),
				resolved.sizes.desktop[size],
				resolved.sizes.touch[size],
				String(sizePx("room", size)),
				SIZE_USE[size],
			]),
		),
		"",
		`An icon's stroke is a weight on Lucide's 24-unit grid, so it scales with the icon: \`line\` ${ICON_STROKE.line}, an icon's own, and \`mark\` ${ICON_STROKE.mark}, a mark that carries meaning at the meta size (a checkbox's tick and dash, a change mark's glyph), which at ${resolved.sizes.desktop["icon-meta"]} draws ${(ICON_STROKE.mark * sizePx("desktop", "icon-meta")) / 24} px where \`line\` draws 1 px across two pixel rows at half coverage. No component spells a stroke number.`,
		"",
		`Widths of lifted layers, never stretched to their container, and of a frame's fixed regions, each a count of the space base (the sidebar is ${WIDTH_VALUE.sidebar} of them) so no font moves it: ${PX_WIDTHS.map((width) => `${code(width)} ${resolved.widths[width]}`).join(", ")}. The short label's measure is characters: ${MEASURES.map((width) => `${code(width)} ${resolved.widths[width]} (native ${resolved.nativeMeasures[width]}, at the body size, so the size of the text it is read in is lost there)`).join(", ")}. Breakpoints: ${BREAKPOINTS.map((bp) => `${code(bp)} ${resolved.breakpoints[bp]}`).join(", ")}; they are the only responsive variants, of the viewport (\`tablet:\`) and, on the web, of a Pane's width (\`page-tablet:\`, \`page-max-tablet:\`) and of a Place's (\`place-max-tablet:\`), by which a Place stands its last Pane alone, one of a list row's (\`row-two-line:\`, below \`rowOneLine\`, ${rowOneLine(resolved.knobs.size)} px), by which a row stands its meta under its title, and one of a rules list's (\`rules-stacked:\`, below \`rulesOneRow\`, ${rulesOneRow(resolved.knobs.size)} px), by which a rule stacks its terms, and one of a Pane's (\`definitions-stacked:\`, below \`definitionsOneRow\`, ${definitionsOneRow(resolved.knobs.size)} px), by which a definition row stands its value under its label as touch does, and one of an action bar's (\`acts-stacked:\`, up to \`actsStackedMax\`, ${actsStackedMax(resolved.knobs.size)} px), by which its acts stack one per row across the block it closes, and two of a Pane bar's: \`trail-whole:\` (from \`trailWhole\`, ${trailWhole(resolved.knobs.size)} px), by which a trail stands whole and below which the places between its top and current place fold into one menu, and \`context-whole:\` (from \`contextWhole\`, ${contextWhole(resolved.knobs.size)} px), by which the context pick stands in the bar and below which it is a row of the More menu.`,
		"",
		"## Elevation & Depth",
		"",
		`A card at rest has a hairline and no shadow. Two elevations lift a layer, each per mode: ${SHADOW_ELEVATIONS.map((elevation) => `${code(`shadow-${elevation}`)} (light ${code(resolved.shadows.light[elevation])}, dark ${code(resolved.shadows.dark[elevation])})`).join("; ")}. \`shadow-float\` lifts a popover, a menu, a picker's list, a toast and an act floating over what scrolls (a touch Place's act, a Thread's Latest); \`shadow-modal\` a dialog, a sheet and a command palette. In dark the lift is carried by the \`raised\` step and the hairline as much as by the shadow. The hairline is ${HAIRLINE_PX} px; the focus ring is \`ring\` at ${RING_PX} px, ${RING_OFFSET_PX} px outside the box, drawn inward inside a list (in the room ${HAIRLINE_PX} and ${RING_PX} canvas units, ${HAIRLINE_PX * tvUnit} and ${RING_PX * tvUnit} px at 1920 × 1080). The layers over the page stand in one order, each \`--layer-<layer>\` read as \`z-(--layer-<layer>)\` on the web: ${STACK_ORDER.map((layer) => `${code(layer)} ${rootTokens(resolved)[`--layer-${layer}`]}`).join(" < ")}, the page at 0, a part lifted inside the page staying in it. The Shell's sidebar (its rail and column, one body) stands on \`sidebar\`, over the page as it slides and under a sheet's scrim; a sheet's scrim and the sheet stand on \`sheet\`, a popover over a sheet it opens from, and the toasts over both, so a toast raised while a sheet or a confirm is open is seen and its dismiss pressed.`,
		"",
		"## Shapes",
		"",
		...table(
			["Radius", "Value", "Rounds"],
			RADIUS_ROLES.map((role) => [
				code(role),
				resolved.radii[role],
				RADIUS_USE[role],
			]),
		),
		"",
		"## Components",
		"",
		"The front matter's components are the matrix class sets: one entry per axis value of each matrix group, a group's label layer folded into it, and one per single class set. Borders, weights, gaps and side paddings stay in the class strings. Every component the roster ships, the matrix groups, their class sets and single class sets it draws and the states it has:",
		"",
		`A docked sheet's body keeps ${DOCKED_FLOOR_ROWS} rows (\`row\`) at least and scrolls past ${SHEET_DOCKED_BODY_SHARE * 100}% of its foot's region. A docked foot leaves the log above it ${DOCKED_LOG_FLOOR_ROWS} rows: where the region is short the body gives to that floor first, then to its own floor and below it, then the log goes, and the sheet's head, foot line and submit never give.`,
		"",
		...table(
			["Component", "Layer", "Draws", "States"],
			rosterEntries().map(([layer, name, entry]) => [
				code(name),
				entry.platforms?.length === 1
					? `${layer}, ${entry.platforms[0]} only`
					: layer,
				entry.draws.map(code).join(", ") || "none",
				entry.states.join(", "),
			]),
		),
		"",
		"A component owns the tokens it may draw: a class set it draws that spells a type role, a colour, a radius, a spacing role, a size or a shadow outside its row is a contract error. A colour ending in `-` is a family (`chip-` is every chip role).",
		"",
		...table(
			[
				"Component",
				"Roles",
				"Colours",
				"Radii",
				"Spacing",
				"Sizes",
				"Elevation",
			],
			rosterEntries().flatMap(([, name, { owns }]) =>
				owns
					? [
							[
								code(name),
								...[
									owns.roles,
									owns.colors,
									owns.radii,
									owns.spacing,
									owns.sizes,
									owns.elevation,
								].map((list) => list?.map(code).join(", ") || "none"),
							],
						]
					: [],
			),
		),
		"",
		"### Motion",
		"",
		`Durations are read as \`duration-<rung>\`; every rung is 0 under \`prefers-reduced-motion: reduce\`. A box's size or place never animates through layout (width, height, top, left, margin, padding, a grid track): it moves by a transform. Colour, opacity, transform, clip-path and filter may transition. A navigation, a read's first answer and a block the viewer adds or removes land at once. A spinner loops at ${motion.loop} ms outside the scale and keeps turning under reduced motion. An animation that carries state rather than motion (a scroll-driven one that decides whether a name stands) is \`!important\` in a cascade layer, so a stable-shot setup that switches motion off with an unlayered \`animation: none !important\` does not reach it.`,
		"",
		...table(
			["Duration", "Value", "Times"],
			DURATIONS.map((rung) => [
				code(rung),
				`${motion.durations[rung]} ms`,
				DURATION_USE[rung],
			]),
		),
		"",
		...table(
			["Curve", "Value", "Eases"],
			EASINGS.map((easing) => [
				code(easing),
				code(`cubic-bezier(${motion.easings[easing].join(", ")})`),
				EASING_USE[easing],
			]),
		),
		"",
		"#### Moves",
		"",
		"A component names the moves it makes in the roster's `motion` field: a class-set move (answer, give, toggle, layer, block, flow, value, wait) is a class set it draws, a hook move (follow, stream) a marker its source imports.",
		"",
		...table(
			["Move", "Answers"],
			MOVES.map((move) => [code(move), MOVE_USE[move]]),
		),
		"",
		"#### Motion tokens",
		"",
		"Each is a CSS custom property on the web and a number in `deriveTheme().motion` and the phone's `tuned` record; the range is what the tuning bench allows. Under reduced motion every rung and `--tick` are 0 and the pulse stills; the wait and act delays hold.",
		"",
		...table(
			["Token", "Variable", "Value", "Range"],
			MOTION_KNOBS.map((knob) => [
				code(knob.name),
				code(knob.cssVar),
				`${knob.default}${knob.unit}`,
				`${knob.min}${knob.unit} to ${knob.max}${knob.unit}`,
			]),
		),
		"",
		"#### Motion per component",
		"",
		...table(
			["Component", "Moves"],
			rosterEntries().map(([, name, entry]) => [
				code(name),
				entry.motion.map(code).join(", ") || "none",
			]),
		),
		"",
		"## Do's and Don'ts",
		"",
		"- Do pick the component that owns the shape before writing markup.",
		"- Do set a knob to move a scale; don't set a token.",
		"- Don't pass `class`, `className`, `classList` or `style` to a component; a look the matrices lack is a new matrix class set.",
		"- Do use tokens only: no literal color, pixel size or arbitrary value.",
		"- Do draw one `title` per screen, no `heading` inside a row, no `caption` sentence; emphasis is weight, never size.",
		"- Do keep text at 4.5:1 or more on its fill; the contract measures every pair it draws.",
		"- Do time motion with a duration rung and a contract curve; don't write a literal duration.",
		`- Do take every word a component draws from \`words\`; a sentence is a prop. A counted word (${COUNTED_WORD_KEYS.map(code).join(", ")}) is \`{ one, other }\`, each form spelling \`{count}\` where the number stands, drawn through \`counted(word, count)\`. A blank word (${BLANK_WORD_KEYS.map(code).join(", ")}) spells its named blanks as \`{name}\` where each value stands, drawn through \`filled(word, values)\`.`,
		"",
	];
}

export function designMd(resolved: ResolvedTheme): string {
	return [...frontMatter(resolved), "", ...body(resolved)].join("\n");
}
