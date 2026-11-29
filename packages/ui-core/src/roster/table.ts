import { cva } from "class-variance-authority";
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
import { ANSWER, matrix, PRESS, ROW_WASH } from "./shared.ts";

export const tableEntry: RosterEntry = {
	states: [...PRESS, "loading", "empty", "error", "selected", "more"],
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

const TABLE_ROW = matrix({
	base: `border-b border-edge ${ANSWER}`,
	variants: {
		state: ROW_WASH,
	},
	defaultVariants: { state: "rest" },
});
export const tableRow = cva(TABLE_ROW.base, TABLE_ROW);

const TABLE_HEAD = matrix({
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
export const tableHead = cva(TABLE_HEAD.base, TABLE_HEAD);

const TABLE_HEAD_LABEL = matrix({
	base: "text-meta leading-meta font-medium",
	variants: {
		sort: {
			none: "text-ink-meta",
			sorted: "text-ink-body",
		},
	},
	defaultVariants: { sort: "none" },
});
export const tableHeadLabel = cva(TABLE_HEAD_LABEL.base, TABLE_HEAD_LABEL);

const TABLE_FROZEN_CELL = matrix({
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
export const tableFrozenCell = cva(TABLE_FROZEN_CELL.base, TABLE_FROZEN_CELL);

const TABLE_CHANGE_VALUE = matrix({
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
export const tableChangeValue = cva(
	TABLE_CHANGE_VALUE.base,
	TABLE_CHANGE_VALUE,
);

export const TABLE = "text-body";
export const TABLE_CELL = "py-gap border-x border-transparent px-pad";
export const TABLE_FROZEN = "bg-surface";
export const TABLE_CHANGE = "gap-gap text-ink-meta";
export const TABLE_NAME = "gap-gap";
