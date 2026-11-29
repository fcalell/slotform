import type {
	Act,
	ChangeKind,
	ChipMark,
	Dragged,
	Drop,
	Fact,
	FieldControl,
	IconAct,
	IconLinkAct,
	MenuEntry,
	OptionPick,
	Route,
	RowLeading,
	RowTitle,
	RowTrailing,
	Run,
	Runs,
	StatusMark,
} from "./descriptors.ts";
import type { RosterEntry } from "./shared.ts";
import { ANSWER, build, CARD, matrix, ROWS } from "./shared.ts";

export const sectionEntry: RosterEntry = {
	props: [
		"title",
		"description",
		"folded",
		"onToggle",
		"act",
		"more",
		"items",
		"groups",
		"reorder",
		"read",
		"empty",
		"children",
	],
	draws: [
		"SECTION",
		"DROP_ON",
		"DROP_LINE",
		"SECTION_HEAD",
		"PAGE_TITLE_FLOOR",
		"SECTION_HEAD_ROW",
		"SECTION_ACTS",
		"SECTION_BODY",
		"SECTION_TITLE",
		"SECTION_LABEL",
		"SECTION_TOGGLE",
		"TEXT.role.heading",
		"TEXT.role.meta",
		"TEXT.role.body",
		"TEXT_STRONG.role.body",
		"EMPTY_COLUMN",
		"EMPTY_TEXT",
		"EMPTY_LINE",
		"EMPTY_SENTENCE",
		"CARD_PART",
		"EMPTY_MARK",
		"ICON.fit.control",
		"ICON.fit.body",
		"COUNT",
		"COUNT_LABEL",
		"BUTTON.act.secondary",
		"BUTTON.act.destructive",
		"BUTTON_LABEL.act.secondary",
		"BUTTON_LABEL.act.destructive",
		"PAINT.kind.glyphs",
		"SCRAMBLE",
		"PAINT.kind.control",
		"TEXT.role.caption",
		"LINE_BOX.role.meta",
		"CHEVRON",
		"GROUP",
		"LIST_BAND",
		"BLOCK_IN",
		"CODE_NAME",
		"ROW.state.rest",
		"ROW.state.highlighted",
		"ROW.state.pressed",
		"ROW.state.selected",
		"ROW.state.selected-hover",
		"ROW_TITLE",
		"ROW_INLINE",
		"ROW_MARK",
		"ROW_CURRENT_BAR",
		"ROW_PROGRESS",
		"METER_TRACK",
		"METER_FILL",
		"ROW_STEPS",
		"ROW_STEP",
		"TREE_RAIL",
		"TREE_BLEED",
		"ROW_LEADING",
		"ROW_LEADING_STATUS",
		"ROW_TEXT",
		"ROW_END",
		"ROW_TEXT_FLOOR",
		"ROW_META_LINE",
		"ROW_TRAILING",
		"ROW_MARKS",
		"ROW_WARNING",
		"LOCK_GLYPH",
		"ROW_ACTS",
		"CHANGE_MARK",
		"CHECKBOX",
		"CHECKBOX_MARK",
		"ICON",
		"AVATAR",
		"AVATAR_LABEL",
		"STATUS",
		"STATUS_DOT",
		"STATE_CHIP",
		"STATE_CHIP_LABEL",
		"STATUS_SPINNER",
		"STATUS_LABEL",
		"SPINNER",
		"SPINNER_TRACK",
		"SPINNER_ARC",
		"BUSY_GLYPHS",
		"MENU",
		"MENU_GROUP",
		"MENU_LABEL",
		"CHIP",
		"CHIP_DOT",
		"CHIP_LABEL",
		"FIELD.trailing.none",
		"FIELD.state.rest",
		"FIELD.state.error",
		"FIELD_VALUE.kind.text",
		"FIELD_PLACEHOLDER",
		"ROW_ENTRY",
		"FIELD_ERROR_LINE",
		"LINE_BOX.role.body",
		"PAINT.kind.box",
		"FLOW_IN",
		"DEFINITION_BOX",
		"DEFINITION_LINE",
		"DEFINITION_UNDER",
		"DEFINITION_LABEL",
		"DEFINITION_NAME",
		"DEFINITION_VALUE",
		"DEFINITION_ABSENT",
		"ROW_RETRY",
		"TEXT.role.code",
		"LINK.fit.inline",
		"FILE_COUNT",
		"FILE_COUNT_YIELD",
		"FILE_COUNTS",
		"FILE_PATH",
		"FILE_PATH_PART",
		"SWAP_IN",
		"SWAP_OUT",
	],
	states: [
		"rest",
		"hover",
		"focus",
		"active",
		"disabled",
		"loading",
		"empty",
		"error",
		"busy",
		"stale",
		"paused",
		"more",
		"selected",
	],
	motion: ["answer", "give", "toggle", "wait", "block", "flow", "value"],
	owns: {
		roles: ["heading", "meta", "body", "caption", "code"],
		colors: [
			"accent",
			"ink-body",
			"ink-meta",
			"edge",
			"skeleton",
			"wash-hover",
			"wash-press",
			"ring",
			"danger",
			"fill-neutral",
			"band",
			"ink-mark",
			"surface",
			"ink-disabled",
			"ink-error",
			"edge-error",
			"wash-selected",
			"wash-selected-hover",
			"accent-ink",
			"ok",
			"warn",
			"chip-amber",
			"avatar-",
			"chip-",
			"fill-disabled",
			"edge-strong",
			"toggle-on",
			"toggle-on-hover",
			"on-accent",
		],
		radii: ["row", "control", "chip", "card", "full"],
		spacing: ["gap", "stack", "pad"],
		sizes: [
			"icon-meta",
			"icon",
			"target",
			"empty",
			"control",
			"icon-control",
			"line-body",
			"dot",
			"measure-short",
			"row",
			"figures",
			"measure",
			"hairline",
		],
	},
};

export interface RowEntry {
	label: string;
	field: FieldControl<string>;
	placeholder?: string;
	act: Act;
	error?: string;
}

export interface Lock {
	reason: string;
	href?: Route;
}

/** A row of a Section's sheet: a row item or a file; `"path" in row` tells the last. */
export type Row<V extends string | null = string, Q = unknown> =
	| RowItem<V, Q>
	| FileItem;

/** One row of a Section's sheet, a fact or a thing alike: it draws whichever regions it fills, on one box. */
export interface RowItem<V extends string | null = string, Q = unknown> {
	/** The row's React key, unique across the whole sheet, a tree's children included; the label's text, then the title's, when none is given. A row whose title is not words (a selection, `{ absent }`, a status) gives its own `key`. */
	key?: string;
	/** Where the row stands in a change set: its mark at the row's start, ahead of the leading mark (a set's untouched rows are `unchanged`, so the titles line up). */
	change?: ChangeKind;
	/** What the row is, in the aligned column ahead of its text (a short phrase; wraps to the room its title leaves), at the body role in the meta ink; `{ code }` is a machine name (a key, a path) in the code role, in the meta ink too. */
	label?: string | { code: string };
	/** The row's leading mark: a glyph, a status, an avatar, a type's mark (its `label` names it) or a tick that chooses the row. */
	leading?: RowLeading;
	/** What the row names (a short phrase; truncates at its end, wraps whole while `wrap`, whether the row has a `label` or not); runs of words and `{ code }` draw the code bare in the mono, as a machine name in a row stands (`guide/face-type.md`, "Type"); the platform widens it to a `Datum`. */
	title?: RowTitle;
	/** What the row says of itself, in the order given: its facts (`Fact`), each one fact and each drawn as one badge, a box that never breaks inside, whole badges wrapping to the next line with no separator between them (`guide/face-badges.md`, "Badges"). */
	facts?: readonly Fact[];
	/** The one sentence under the title: a remedy, a schedule, an error, what a setting does. */
	line?: Run | Runs;
	/** A value in the row's end group (an age, a count, a word), cut with an ellipsis to the room the end's controls and acts leave. */
	trailing?: RowTrailing;
	/** What the row holds or why it cannot change here, a lock mark among the marks after the status and the warning (a short phrase); with an `href` the lock links to what holds the fact. */
	lock?: string | Lock;
	/** An input and its act under the title, in the facts' place; give `facts` back once the act settles. */
	entry?: RowEntry;
	/** The steps of the work the row's act pends on, one line each in the facts' place. */
	steps?: readonly StatusMark[];
	/** How far a running task has got, as a bar along the row's foot, in the padding under its text, so the row's height is the same with it and without: `value` of `max` (a `max` of 0 or under draws none; a `value` past it is full). */
	progress?: { value: number; max: number };
	/** The row stands off a highlighted path: its title in the meta ink, still a hit and focusable. */
	dim?: boolean;
	/** The title is a passage read whole: it wraps to every line instead of truncating. */
	wrap?: boolean;
	/** A setting that changes the row's fact in place, named by the label; the platform widens `checked` to a `Datum`. */
	switch?: { checked: boolean; onChange: (checked: boolean) => unknown };
	/** A pick that chooses in place and applies at once, in the end group; the platform widens `options` and `value` to a `Datum`. */
	pick?: Omit<OptionPick<V>, "act" | "several">;
	/** The row's one act at its end, ahead of the more act, or a link to a route: an icon act, its label the accessible name and the tooltip; the row's other acts are its `more`. The platform widens it to a `Datum`. */
	act?: IconAct | IconLinkAct;
	/** The row's acts, in a menu under the more act at its end; the platform widens it to a `Datum`. */
	more?: readonly MenuEntry[];
	/** Where the row goes when opened; the row is current at it and at every address below it (`isCurrent`). */
	href?: string;
	/** Whether the row is current, whatever its `href`: `true` for the open record, or a place whose page has opened a record at an address outside its own; `false` for a second row of the open record's address (one listed twice, as a kind's page and again among the stale ones), so the record is current once. */
	selected?: boolean;
	/** Opens what the row names. */
	onOpen?: () => void;
	/** What a drag of the row carries to a drop: the kind the drops accept by and the rows (this row's id, or the pick it stands in). A row with one is dragged by a press that moves (a finger after a hold). */
	drag?: Dragged;
	/** The drop this row is: what a drag it accepts does when released on the row. */
	drop?: Drop<Q>;
	/** The row's children, which make the sheet a tree: they draw one level in under it, and its fold act folds them. */
	children?: readonly RowItem<V, Q>[];
	/** Whether the Section's head counts the row, Absent, a top-level row counts and a nested row (a part of its parent) does not. */
	counted?: boolean;
	/** The key of the Section's `groups` entry the row stands in; a tree's group is its root rows', children following their parent. */
	group?: string;
}

/** A band over a Section's rows: the rows whose `group` is its `key`, under its label, the count of those rows (none where it is the Section's one band and holds every row, the heading's count being the same) and its act. */
export interface Band {
	/** The key the rows' `group` names. */
	key: string;
	/** The band's label (a short phrase; truncates). */
	label: string;
	/** The band's one icon act at its end, or a link to a route. */
	act?: IconAct | IconLinkAct;
}

/** A changed file in a review's sheet. */
export interface FileItem {
	/** The row's React key, unique across the sheet. */
	key: string;
	/** The file's path (the directory gives way first when it is too long, then the name's middle). */
	path: string;
	/** Lines added; zero draws nothing. */
	added: number;
	/** Lines removed; zero draws nothing. */
	removed: number;
	/** Whether the reviewer has seen the file: a tick when seen, a ring when not; absent, the file glyph leads. */
	seen?: boolean;
	/** Where the file stands in a change set: the change mark at the row's start. */
	change?: ChangeKind;
	/** Why the file is listed, a data value's chip between the path and the counts. */
	chip?: ChipMark;
	/** Where the row goes when opened; the row is selected at it. */
	href?: string;
	/** Opens the file. */
	onOpen?: () => void;
}

export const FILE_PATH_PART = matrix({
	base: "",
	variants: {
		part: {
			directory: "text-ink-meta",
			name: "font-medium text-ink-body",
		},
	},
});

export const FILE_COUNT = matrix({
	base: "min-w-figures",
	variants: {
		kind: {
			added: "text-ok",
			removed: "text-danger",
		},
	},
});

export const filePathPart = build(FILE_PATH_PART);
export const fileCount = build(FILE_COUNT);

export const FILE_PATH = "text-code leading-code font-mono";
export const FILE_COUNTS =
	"gap-gap tabular-nums text-meta leading-meta font-normal";
export const FILE_COUNT_YIELD = "basis-figures shrink-100000 min-w-min";

export const SECTION = "gap-gap";
export const SECTION_HEAD = "gap-gap";
export const SECTION_LABEL =
	"text-caption leading-caption tracking-label font-medium uppercase text-ink-meta";
export const SECTION_HEAD_ROW = "gap-stack";
export const SECTION_ACTS = "gap-gap";

export const SECTION_BODY = "gap-stack";
export const SECTION_TITLE = "gap-gap";
export const SECTION_TOGGLE = `gap-gap min-h-target px-gap rounded-row ${ANSWER}`;

export const GROUP = `${CARD} ${ROWS}`;
