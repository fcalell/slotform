import { cva } from "class-variance-authority";
import type { Query } from "../read.ts";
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
import { ANSWER, EDGE_SPACE, matrix, PRESS, ROW_WASH } from "./shared.ts";

export const tableEntry: RosterEntry = {
	states: [...PRESS, "loading", "empty", "error", "selected", "more"],
};

/** A column's width: the short measure of a label or a quarter of the table's width. */
export type ColumnWidth = "measure-short" | "1/4";

interface ColumnBase {
	/** The column's key, unique in the table. */
	key: string;
	/** The column's head, a short phrase that wraps to a second line before it cuts. */
	label: string;
	/** The column's width; without one it shares what the others leave, a column of figures standing at half the short measure. */
	width?: ColumnWidth;
	/** The head sorts the rows: words from A, figures and ages largest first, then turned over, then off. */
	sortable?: boolean;
	/** The cells wrap onto further lines and hyphenate instead of truncating; on touch the cell is the row's line. */
	wrap?: boolean;
	/** The column starts out of the grid, shown again from the columns menu; the leading column is never hidden. */
	hidden?: boolean;
}

/** A column by the kind of value its cells hold: `text`, `source` (mono), `number`, `chip` (on the column's `family`), `status`, `age` (an ISO moment) or `change` (a value before and after), its `cell` reading the value from an item. */
export type TableColumn<T = never> = (
	| (ColumnBase & {
			/** The kind of value the cells hold. */
			kind?: "text" | "source" | "number" | "status" | "age" | "change";
	  })
	| (ColumnBase & {
			/** A column of chips. */
			kind: "chip";
			/** The chip family a string cell draws on. */
			family: ChipFamily;
	  })
) & {
	/** Reads the cell's value from the item. */
	cell: (item: T) => TableCell;
};

/** A `change` cell's value: a null `before` is a value added, a null `after` a value removed. */
export interface ChangeCell {
	/** What the value was, a short phrase. */
	before: string | null;
	/** What the value is, a short phrase. */
	after: string | null;
}

/** A cell's value by its column's kind: a string, a number, a status mark, a chip mark naming its own family, a change, or null for an empty cell. */
export type TableCell =
	string | number | StatusMark | ChipMark | ChangeCell | null;

/** What a table says of a row beside its tick, each a short phrase under the row's leading cell. */
export interface ChoiceRegions<T> {
	/** Why the row cannot be ticked. */
	blocked?: (item: T) => string | undefined;
	/** Why a rule moved the row's tick. */
	moved?: (item: T) => string | undefined;
}

/** The rows a table ticks, controlled. */
export interface TableChoice<T> extends ChoiceRegions<T> {
	/** The ticked ids. */
	chosen: readonly string[];
	/** Hears the set a tick makes; apply your rule and hand it back through `chosen`. */
	onChange: (ids: string[]) => void;
}

/** The rows a table ticks over a paginated read, controlled. */
export interface TablePick<T, Q = unknown> extends ChoiceRegions<T> {
	/** The ids, or a window read's query less the ids unticked, as the server counted it. A mutation takes it as `selectionOf(picked)`. Another query clears it. */
	picked: Picked<Q>;
	/** Hears the pick the viewer's tick makes. */
	onPick: (picked: Picked<Q>) => void;
	/** The selection read that counts what the mutation may act on, asked on choose-all alone: `(query) => api.x.selection.query(query)`. Without it choose-all ticks the rows loaded. */
	all?: (query: Q) => Query<{ count: number; snapshot: string }>;
	/** The row's revision, for a mutation over versioned records: the pick carries each ticked row's. */
	revision?: (item: T) => string;
}

/** A table row's own regions, each read from the item; `A` and `M` are the act and the more menu a platform draws. */
export interface TableRowRegions<
	T,
	Q = unknown,
	A = IconAct | IconLinkAct,
	M = readonly MenuEntry[],
> {
	/** The row's id, unique in the table. */
	id: (item: T) => string;
	/** The leading cell's link, so the row opens in a new tab. */
	href?: (item: T) => Route | undefined;
	/** What is wrong with the row, a short phrase after its leading cell's name. */
	warning?: (item: T) => string | undefined;
	/** Where the row stands in a change set, its mark ahead of the name. */
	change?: (item: T) => ChangeKind | undefined;
	/** The row's one act at its end, an icon act or a link carrying its own wiring. */
	act?: (item: T) => A | undefined;
	/** The row's other acts, in a menu after its act. */
	more?: (item: T) => M | undefined;
	/** The drop this row is, as a `RowItem`'s `drop`. */
	drop?: (item: T) => Drop<Q> | undefined;
}

/** A collection's rows as a drag's source. */
export interface DragSource {
	/** The kind of what a row carries. */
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
	base: `gap-gap py-gap border-x ${EDGE_SPACE} px-pad ${ANSWER}`,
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
	base: "",
	variants: {
		state: {
			rest: "",
			selected: "before:bg-wash-selected",
		},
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
	base: "text-old-body leading-old-body font-normal",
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

export const TABLE = "text-old-body";
export const TABLE_CELL = `py-gap border-x ${EDGE_SPACE} px-pad`;
export const TABLE_FROZEN = "bg-old-surface";
export const TABLE_FROZEN_WASH =
	"before:absolute before:inset-0 before:-z-1 before:transition-[background-color] before:duration-fast before:ease-out active:before:duration-instant";
export const TABLE_CHANGE = "gap-gap text-ink-meta";
export const TABLE_NAME = "gap-gap";
