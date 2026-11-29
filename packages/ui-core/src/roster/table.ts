import type { ChipFamily } from "../tokens.ts";
import type {
	ChangeKind,
	ChipMark,
	Drop,
	IconAct,
	IconLinkAct,
	MenuEntry,
	Picked,
	Route,
	StatusMark,
} from "./descriptors.ts";
import type { RosterEntry } from "./shared.ts";
import { ANSWER, build, matrix, PRESS, ROW_WASH } from "./shared.ts";

export const tableEntry: RosterEntry = {
	props: [
		"columns",
		"items",
		"row",
		"label",
		"selected",
		"current",
		"choose",
		"drag",
		"reorder",
		"onOpen",
		"onEdit",
	],
	draws: [
		"CHECKBOX",
		"CHECKBOX_MARK",
		"CHANGE_MARK",
		"CHIP.family.teal",
		"CHIP.trailing.none",
		"ROW_CURRENT_BAR",
		"CHIP_LABEL.family.teal",
		"FIELD.state.rest",
		"FIGURES",
		"ICON.fit.meta",
		"LOCK_GLYPH",
		"SPINNER",
		"SPINNER_ARC",
		"SPINNER_TRACK",
		"STATUS",
		"STATUS_DOT",
		"STATUS_LABEL",
		"STATUS_SPINNER",
		"ROW_WARNING",
		"TABLE",
		"TABLE_CELL",
		"TABLE_CHANGE",
		"TABLE_NAME",
		"TABLE_CHANGE_VALUE.kind.added",
		"TABLE_CHANGE_VALUE.kind.after",
		"TABLE_CHANGE_VALUE.kind.before",
		"TABLE_CHANGE_VALUE.kind.removed",
		"CARD",
		"TABLE_FROZEN",
		"TABLE_FROZEN_CELL",
		"TABLE_HEAD",
		"TABLE_HEAD_LABEL",
		"TABLE_ROW",
		"ROW_ACTS",
		"DROP_LINE",
		"TEXT.role.body",
		"TEXT.role.code",
		"TEXT.role.meta",
		"TEXT_STRONG.role.body",
		"PAINT.kind.box",
		"PAINT.kind.glyphs",
		"SCRAMBLE",
		"PAINT.kind.control",
		"CHEVRON",
		"ICON_BUTTON.fit.body",
		"MENU.lines.popover",
		"MENU_GROUP.place.first",
		"MENU_LABEL.kind.act",
		"POPOVER",
		"LAYER_POPOVER",
		"OPTION_ROW",
	],
	states: [...PRESS, "loading", "empty", "error", "selected", "more"],
	motion: ["answer", "toggle", "wait"],
	owns: {
		roles: ["body", "meta", "code", "caption"],
		colors: [
			"edge",
			"ink-meta",
			"ink-body",
			"ring",
			"chip-teal-soft",
			"chip-teal-ink",
			"toggle-on",
			"on-accent",
			"ok",
			"wash-hover",
			"accent-ink",
			"edge-strong",
			"surface",
			"danger",
			"warn",
			"chip-amber",
			"wash-press",
			"wash-selected",
			"wash-selected-hover",
			"edge-hover",
			"toggle-on-hover",
			"skeleton",
			"ok-soft",
			"danger-soft",
			"fill-disabled",
			"ink-disabled",
			"accent",
			"raised",
			"edge-raised",
		],
		radii: ["full", "chip", "control", "popover", "row"],
		spacing: ["pad", "gap", "page"],
		sizes: [
			"measure",
			"target",
			"icon-meta",
			"row",
			"icon-control",
			"dot",
			"icon",
			"line-body",
			"hairline",
			"popover",
		],
		elevation: ["float"],
	},
};

export type ColumnWidth = "measure-short" | "1/4";

interface ColumnBase {
	key: string;
	label: string;
	width?: ColumnWidth;
	sortable?: boolean;
	wrap?: boolean;
	locked?: boolean;
	hidden?: boolean;
}

export type TableColumn<T = never> = (
	| (ColumnBase & { kind?: "text" | "source" | "number"; edit?: "input" })
	| (ColumnBase & { kind: "chip"; family: ChipFamily; edit?: never })
	| (ColumnBase & { kind: "status" | "age" | "change"; edit?: never })
) & { cell: (item: T) => TableCell };

export interface ChangeCell {
	before: string | null;
	after: string | null;
}

export type TableCell =
	| string
	| number
	| StatusMark
	| ChipMark
	| ChangeCell
	| null;

export interface ChoiceRegions<T> {
	blocked?: (item: T) => string | undefined;
	moved?: (item: T) => string | undefined;
}

export interface TableChoice<T> extends ChoiceRegions<T> {
	chosen: readonly string[];
	onChange: (ids: string[]) => void;
}

export interface TablePick<T, Q = unknown> extends ChoiceRegions<T> {
	picked: Picked<Q>;
	onPick: (picked: Picked<Q>) => void;
}

export type CellValue = string | number | null;

export interface TableRowRegions<T, Q = unknown> {
	id: (item: T) => string;
	href?: (item: T) => Route | undefined;
	editable?: (item: T) => boolean;
	locked?: (item: T) => readonly string[] | undefined;
	warning?: (item: T) => string | undefined;
	change?: (item: T) => ChangeKind | undefined;
	act?: (item: T) => IconAct | IconLinkAct | undefined;
	more?: (item: T) => readonly MenuEntry[] | undefined;
	drop?: (item: T) => Drop<Q> | undefined;
}

export interface DragSource {
	kind: string;
}

export const TABLE_ROW = matrix({
	base: `border-b border-edge ${ANSWER}`,
	variants: {
		state: ROW_WASH,
	},
	defaultVariants: { state: "rest" },
});

export const TABLE_HEAD = matrix({
	base: `gap-gap py-gap border-x border-transparent px-pad ${ANSWER}`,
	variants: {
		state: {
			rest: ROW_WASH.rest,
			highlighted: ROW_WASH.highlighted,
			pressed: ROW_WASH.pressed,
		},
	},
	defaultVariants: { state: "rest" },
});

export const TABLE_HEAD_LABEL = matrix({
	base: "text-meta leading-meta font-medium",
	variants: {
		sort: {
			none: "text-ink-meta",
			sorted: "text-ink-body",
		},
	},
	defaultVariants: { sort: "none" },
});

export const TABLE_FROZEN_CELL = matrix({
	base: ANSWER,
	variants: {
		state: ROW_WASH,
		edge: {
			none: "",
			end: "border-e-edge",
			start: "border-s border-edge",
		},
	},
	defaultVariants: { state: "rest", edge: "none" },
});

export const TABLE_CHANGE_VALUE = matrix({
	base: "text-body leading-body font-normal",
	variants: {
		kind: {
			before: "text-ink-meta",
			after: "text-ink-body",
			added: "rounded-chip bg-ok-soft px-gap text-ink-body",
			removed: "rounded-chip bg-danger-soft px-gap text-ink-body line-through",
		},
	},
	defaultVariants: { kind: "after" },
});

export const tableRow = build(TABLE_ROW);
export const tableHead = build(TABLE_HEAD);
export const tableHeadLabel = build(TABLE_HEAD_LABEL);
export const tableFrozenCell = build(TABLE_FROZEN_CELL);
export const tableChangeValue = build(TABLE_CHANGE_VALUE);

export const TABLE = "text-body";
export const TABLE_CELL = "py-gap border-x border-transparent px-pad";
export const TABLE_FROZEN = "bg-surface";
export const TABLE_CHANGE = "gap-gap text-ink-meta";
export const TABLE_NAME = "gap-gap";

export type TableRowState = keyof (typeof TABLE_ROW)["variants"]["state"];
