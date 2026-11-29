import type {
	ChangeCell,
	ChangeKind,
	ChipMark,
	ChoiceRegions,
	ColumnWidth,
	Drop,
	IconAct,
	IconLinkAct,
	IconName,
	MenuEntry,
	Option,
	OptionGroup,
	OptionLeading,
	Picked,
	RecordFact,
	Route,
	RowMark,
	RowTitle,
	Run,
	StatusMark,
	StepState,
	TableCell,
	TableChoice,
	TableColumn,
	TablePick,
	TableRowRegions,
	ToolbarFilter,
} from "./descriptors.ts";
import { formatterFor } from "./format.ts";
import { painting } from "./paint.ts";
import type { Several } from "./pick.ts";
import { isSelection, type Selection } from "./read.ts";
import { nounOf } from "./rules.ts";
import { partText } from "./runs.ts";
import {
	MEASURE_CHARACTERS,
	METER_NEAR,
	MONO_ADVANCE,
	type Tone,
	type Words,
} from "./tokens.ts";

export interface TreeRow<T> {
	item: T;
	key: string;
	depth: number;
	size: number;
	place: number;
	branch: boolean;
	open: boolean;
}

export function treeRows<T>(
	items: readonly T[],
	regions: {
		key: (item: T) => string;
		children: (item: T) => readonly T[] | undefined;
	},
	folded: readonly string[],
): TreeRow<T>[] {
	const rows: TreeRow<T>[] = [];
	const walk = (level: readonly T[], depth: number) => {
		for (const [at, item] of level.entries()) {
			const key = regions.key(item);
			const below = regions.children(item) ?? [];
			const open = !folded.includes(key);
			rows.push({
				item,
				key,
				depth,
				size: level.length,
				place: at + 1,
				branch: below.length > 0,
				open,
			});
			if (open) walk(below, depth + 1);
		}
	};
	walk(items, 0);
	return rows;
}

export type TreeMove =
	| { focus: number }
	| { fold: string; open: boolean }
	| undefined;

export function treeStop(
	rows: readonly Pick<TreeRow<unknown>, "key">[],
	active: string | undefined,
): number {
	return Math.max(
		rows.findIndex((each) => each.key === active),
		0,
	);
}

export function treeMove(
	rows: readonly Pick<TreeRow<unknown>, "key" | "depth" | "branch" | "open">[],
	at: number,
	key: string,
): TreeMove {
	const here = rows[at];
	if (!here) return undefined;
	const last = rows.length - 1;
	switch (key) {
		case "ArrowDown":
			return at < last ? { focus: at + 1 } : undefined;
		case "ArrowUp":
			return at > 0 ? { focus: at - 1 } : undefined;
		case "Home":
			return { focus: 0 };
		case "End":
			return { focus: last };
		case "ArrowRight":
			if (!here.branch) return undefined;
			return here.open ? { focus: at + 1 } : { fold: here.key, open: true };
		case "ArrowLeft": {
			if (here.branch && here.open) return { fold: here.key, open: false };
			const parent = rows.findLastIndex(
				(each, index) => index < at && each.depth < here.depth,
			);
			return parent < 0 ? undefined : { focus: parent };
		}
		default:
			return undefined;
	}
}

export function folding(
	folded: readonly string[],
	key: string,
	open: boolean,
): readonly string[] {
	if (folded.includes(key) === !open) return folded;
	return open ? folded.filter((each) => each !== key) : [...folded, key];
}

export type SheetEntry =
	| { kind: "row"; key: string; index: number; depth: number; ruled: boolean }
	| { kind: "band"; key: string; index: number; count: number; ruled: boolean };

export function sheetEntries(
	rows: readonly { key: string; depth: number; group: number }[],
	bands: readonly { key: string }[] | undefined,
	counted: boolean,
): SheetEntry[] {
	const entries: SheetEntry[] = [];
	const ruled = () => {
		const last = entries.at(-1);
		return last !== undefined && last.kind !== "band";
	};
	const counts = bands?.map(() => 0) ?? [];
	let roots = 0;
	for (const row of rows) {
		if (row.depth > 0) continue;
		roots++;
		if (row.group >= 0) counts[row.group] = (counts[row.group] ?? 0) + 1;
	}
	const lone = counted && counts.length === 1 && counts[0] === roots;
	let shown = 0;
	const bandsTo = (end: number) => {
		for (const band of bands?.slice(shown, end) ?? []) {
			const count = lone ? 0 : (counts[shown] ?? 0);
			entries.push({
				kind: "band",
				key: `band:${band.key}`,
				index: shown,
				count,
				ruled: ruled(),
			});
			shown++;
		}
	};
	for (const [index, row] of rows.entries()) {
		if (row.depth === 0) bandsTo(row.group + 1);
		entries.push({
			kind: "row",
			key: row.key,
			index,
			depth: row.depth,
			ruled: ruled(),
		});
	}
	bandsTo(bands?.length ?? 0);
	return entries;
}

const VALUE_TAIL = 4;

export function valueCut(value: string): { stem: string; tail: string } {
	const characters = Array.from(value);
	if (characters.length <= VALUE_TAIL * 2 || /\s/.test(value))
		return { stem: value, tail: "" };
	const at = characters.length - VALUE_TAIL;
	return {
		stem: characters.slice(0, at).join(""),
		tail: characters.slice(at).join(""),
	};
}

export interface OptionRegions<T, V extends string> {
	value: (item: T) => V;
	label: (item: T) => string;
	line?: (item: T) => string | undefined;
	recommended?: (item: T) => boolean | undefined;
	blocked?: (item: T) => string | undefined;
	group?: (item: T) => string;
}

/** An option's leading by kind, the one reading of it a picker draws from: a glyph, a status's tone, an avatar's name and `src`; each is undefined unless the option leads with it. */
export function optionLeading(option: Pick<Option, "leading"> | undefined): {
	icon: IconName | undefined;
	tone: Tone | undefined;
	avatar: { name: string; src?: string } | undefined;
} {
	const leading: OptionLeading | undefined = option?.leading;
	return {
		icon: leading && "icon" in leading ? leading.icon : undefined,
		tone: leading && "tone" in leading ? leading.tone : undefined,
		avatar: leading && "avatar" in leading ? leading.avatar : undefined,
	};
}

export function optionsOf<T, V extends string>(
	items: readonly T[],
	regions: OptionRegions<T, V>,
): Option<V>[] | OptionGroup<V>[] {
	const optionOf = (item: T): Option<V> => {
		const option: Option<V> = {
			value: regions.value(item),
			label: regions.label(item),
		};
		const line = regions.line?.(item);
		if (line !== undefined) option.line = line;
		if (regions.recommended?.(item)) option.recommended = true;
		const blocked = regions.blocked?.(item);
		if (blocked !== undefined) option.blocked = blocked;
		return option;
	};
	const { group } = regions;
	if (group === undefined) return items.map(optionOf);
	const groups = new Map<string, Option<V>[]>();
	for (const item of items) {
		const label = group(item);
		const held = groups.get(label);
		if (held) held.push(optionOf(item));
		else groups.set(label, [optionOf(item)]);
	}
	return [...groups].map(([label, options]) => ({ label, options }));
}

export interface OneChoice<V extends string> {
	value: V | null;
	onChange: (value: V) => void;
}

export type OptionChoice<V extends string> = OneChoice<V> | Several<V>;

function isOneChoice<V extends string>(
	choice: OptionChoice<V>,
): choice is OneChoice<V> {
	return !Array.isArray(choice.value);
}

export function chosenOf<V extends string>(
	choice: OptionChoice<V>,
): readonly V[] {
	if (!isOneChoice(choice)) return choice.value;
	return choice.value === null ? [] : [choice.value];
}

export function toggled<V extends string | null>(
	values: readonly V[],
	value: V,
): V[] {
	return values.includes(value)
		? values.filter((one) => one !== value)
		: [...values, value];
}

export function optionBlocked(
	option: Option<string | null>,
	chosen: boolean,
): string | undefined {
	return chosen ? undefined : option.blocked;
}

export function optionMeta(
	option: Option<string | null>,
	chosen: boolean,
): string | undefined {
	return optionBlocked(option, chosen) ?? option.line;
}

export function choose<V extends string>(
	choice: OptionChoice<V>,
	option: V,
): void {
	if (isOneChoice(choice)) {
		if (choice.value !== option) choice.onChange(option);
		return;
	}
	choice.onChange(toggled(choice.value, option));
}

export const FOLD_FILTERS_AT = 3;

export function filtersFold(count: number, touch: boolean): boolean {
	return touch ? count > 0 : count >= FOLD_FILTERS_AT;
}

type Filtered = Pick<ToolbarFilter<string | null>, "label" | "value">;

export function filterSet(filter: Filtered): boolean {
	const { value } = filter;
	return Array.isArray(value) ? value.length > 0 : typeof value === "string";
}

export function filterEmpty(filter: Filtered): null | [] {
	return Array.isArray(filter.value) ? [] : null;
}

export function filterChip(
	filter: Filtered,
	options:
		| readonly Option<string | null>[]
		| readonly OptionGroup<string | null>[],
): string {
	const flat = options.flatMap((one) =>
		"options" in one ? one.options : [one],
	);
	const read = (value: string | null) =>
		flat.find((option) => option.value === value)?.label ?? value ?? "";
	const { value, label } = filter;
	if (!Array.isArray(value))
		return `${label}: ${read(typeof value === "string" ? value : null)}`;
	return value.length === 1
		? `${label}: ${read(value[0] ?? null)}`
		: `${label}: ${value.length} ${nounOf(label)}`;
}

export interface TableRecord {
	id: string;
	href: Route | undefined;
	editable: boolean;
	locked: readonly string[] | undefined;
	warning: string | undefined;
	change: ChangeKind | undefined;
	blocked: string | undefined;
	moved: string | undefined;
	act: IconAct | IconLinkAct | undefined;
	more: readonly MenuEntry[] | undefined;
	drop: Drop | undefined;
	cells: Readonly<Record<string, TableCell>>;
}

export function tableRecords<T>(
	items: readonly T[],
	columns: readonly TableColumn<T>[],
	row: TableRowRegions<T>,
	choose?: ChoiceRegions<T>,
	painted = false,
): TableRecord[] {
	const region = <R>(fn: (item: T) => R, item: T): R =>
		painted ? (painting(fn, item) as R) : fn(item);
	return items.map((item) => ({
		id: region(row.id, item),
		href: row.href && region(row.href, item),
		editable: row.editable ? region(row.editable, item) : true,
		locked: row.locked && region(row.locked, item),
		warning: row.warning && region(row.warning, item),
		change: row.change && region(row.change, item),
		blocked: choose?.blocked && region(choose.blocked, item),
		moved: choose?.moved && region(choose.moved, item),
		act: painted ? undefined : row.act?.(item),
		more: painted ? undefined : row.more?.(item),
		drop: painted ? undefined : row.drop?.(item),
		cells: Object.fromEntries(
			columns.map((column) => [column.key, region(column.cell, item)]),
		),
	}));
}

export function cellEdit(
	column: TableColumn,
	leading: boolean,
	edits: boolean,
	row: TableRecord,
): TableColumn["edit"] {
	if (!edits || leading || column.locked || !row.editable) return undefined;
	if (row.locked?.includes(column.key)) return undefined;
	return column.edit;
}

export function cellLocked(
	column: TableColumn,
	leading: boolean,
	edits: boolean,
	row: TableRecord,
): boolean {
	if (!edits || column.locked) return false;
	if (row.locked?.includes(column.key) !== true) return false;
	return leading || column.edit !== undefined;
}

export function tickable(rows: readonly TableRecord[]): TableRecord[] {
	return rows.filter((row) => row.blocked === undefined);
}

export function chooseHead(
	rows: readonly TableRecord[],
	chosen: readonly string[],
): boolean | "mixed" {
	const reach = tickable(rows);
	const held = new Set(chosen);
	const ticked = reach.filter((row) => held.has(row.id)).length;
	if (ticked === 0) return false;
	return ticked === reach.length ? true : "mixed";
}

export function chooseRow(
	chosen: readonly string[],
	id: string,
	on: boolean,
): string[] {
	const rest = chosen.filter((each) => each !== id);
	return on ? [...rest, id] : rest;
}

export function chooseAllToggled(
	rows: readonly TableRecord[],
	chosen: readonly string[],
): string[] {
	const reach = tickable(rows).map((row) => row.id);
	if (chooseHead(rows, chosen) === true) {
		const reached = new Set(reach);
		return chosen.filter((id) => !reached.has(id));
	}
	const held = new Set(chosen);
	return [...chosen, ...reach.filter((id) => !held.has(id))];
}

export interface Chooser {
	ticked: (id: string) => boolean;
	pick: Picked;
	head: boolean | "mixed";
	tick: (id: string, on: boolean) => void;
	tickSet: (on: readonly string[], off: readonly string[]) => void;
	toggleAll: () => void;
	count: number;
	of: number;
	onAll: (all: boolean) => void;
}

const blockedIds = (rows: readonly TableRecord[]) =>
	rows.filter((row) => row.blocked !== undefined).map((row) => row.id);

/** The ids ticked, as a `Chooser`: the head tick and choose-all reach the loaded rows that can be ticked. */
export function idsChooser(
	rows: readonly TableRecord[],
	chosen: readonly string[],
	change: (ids: string[]) => void,
): Chooser {
	const reach = tickable(rows).map((row) => row.id);
	const held = new Set(chosen);
	return {
		ticked: (id) => held.has(id),
		pick: { ids: [...chosen] },
		head: chooseHead(rows, chosen),
		tick: (id, on) => change(chooseRow(chosen, id, on)),
		tickSet: (on, off) => {
			const moved = new Set([...on, ...off]);
			change([...chosen.filter((id) => !moved.has(id)), ...on]);
		},
		toggleAll: () => change(chooseAllToggled(rows, chosen)),
		count: chosen.length,
		of: reach.length,
		onAll: (all) => change(all ? reach : []),
	};
}

function queryHead(
	count: number,
	except: readonly string[],
	blocked: readonly string[],
): boolean | "mixed" {
	if (count === 0) return false;
	return except.every((id) => blocked.includes(id)) ? true : "mixed";
}

/** A `Picked`, as a `Chooser` over the loaded `rows`. */
export function pickChooser<Q>(
	rows: readonly TableRecord[],
	picked: Picked<Q>,
	pick: (picked: Picked<Q>) => void,
	span: { query: Q | undefined; total: number | undefined },
): Chooser {
	const { query, total } = span;
	const reach = tickable(rows).length;
	const of = total ?? reach;
	if ("ids" in picked) {
		const ids = idsChooser(rows, picked.ids, (next) => pick({ ids: next }));
		if (query === undefined) return { ...ids, of };
		const everyRow: Picked<Q> = { query, except: blockedIds(rows) };
		return {
			...ids,
			toggleAll: () => pick(ids.head === true ? { ids: [] } : everyRow),
			of,
			onAll: (all) => pick(all ? everyRow : { ids: [] }),
		};
	}
	const { except } = picked;
	const blocked = blockedIds(rows);
	const count = Math.max(0, of - except.length);
	return {
		ticked: (id) => !except.includes(id),
		pick: picked,
		head: queryHead(count, except, blocked),
		tick: (id, on) =>
			pick({
				query: picked.query,
				except: on ? except.filter((each) => each !== id) : [...except, id],
			}),
		tickSet: (on, off) =>
			pick({
				query: picked.query,
				except: [
					...except.filter((id) => !on.includes(id) && !off.includes(id)),
					...off,
				],
			}),
		toggleAll: () => pick({ ids: [] }),
		count,
		of,
		onAll: (all) =>
			pick(all ? { query: picked.query, except: blocked } : { ids: [] }),
	};
}

/** Whether `choose` is a pick over a query rather than the ids ticked. */
export function isPick<T, Q>(
	choose: TableChoice<T> | TablePick<T, Q>,
): choose is TablePick<T, Q> {
	return "picked" in choose;
}

export function chooseReason(row: TableRecord): string | undefined {
	return row.blocked ?? row.moved;
}

function groupOf(kind: string | undefined): "status" | "words" | undefined {
	if (kind === "status") return "status";
	return kind === undefined || kind === "text" || kind === "source"
		? "words"
		: undefined;
}

export function touchNamed(
	columns: readonly { key: string; kind?: string }[],
): ReadonlySet<string> {
	const alike = (column: { kind?: string }) =>
		columns.filter((other) => groupOf(other.kind) === groupOf(column.kind))
			.length;
	return new Set(
		columns
			.filter(
				(column) =>
					column.kind === "age" || (groupOf(column.kind) && alike(column) > 1),
			)
			.map((column) => column.key),
	);
}

type Counted = { counted?: boolean; children?: readonly object[] };
export function listedRows(rows: readonly object[]): readonly object[] {
	const nested = (row: object): readonly object[] =>
		((row as Counted).children ?? []).flatMap((child) => [
			...((child as Counted).counted === true ? [child] : []),
			...nested(child),
		]);
	return rows.flatMap((row) => [
		...((row as Counted).counted === false ? [] : [row]),
		...nested(row),
	]);
}

export function ownCount(rows: readonly object[]): boolean {
	const listed = listedRows(rows);
	return (
		listed.length === rows.length && listed.every((row, at) => row === rows[at])
	);
}

type PickingRow =
	| { pick?: { options?: unknown }; children?: readonly PickingRow[] }
	| { path: string };

export function optionReads(rows: readonly PickingRow[]): Selection<unknown>[] {
	return rows.flatMap((row) => {
		if ("path" in row) return [];
		const own = row.pick?.options;
		return [
			...(isSelection(own) ? [own] : []),
			...optionReads(row.children ?? []),
		];
	});
}

export const TOUCH_FACT_FITS = MEASURE_CHARACTERS["measure-short"];

export function touchFacts(
	values: readonly string[],
	moved: string | undefined,
): { facts: string[]; said: string[] } {
	const long = (value: string) => value.length > TOUCH_FACT_FITS;
	return {
		facts: [
			...(moved === undefined ? [] : [moved]),
			...values.filter((value) => !long(value)),
		],
		said: values.filter(long),
	};
}

export function isTouchSplit(
	value: unknown,
): value is ReturnType<typeof touchFacts> {
	return (
		typeof value === "object" &&
		value !== null &&
		"facts" in value &&
		"said" in value
	);
}

const FRACTION: Partial<Record<ColumnWidth, number>> = {
	"1/4": 1 / 4,
};

const SHORT = "var(--container-measure-short)";

const WORD_FITS = 12;
const HEAD_SPACE = MEASURE_CHARACTERS["measure-short"] - WORD_FITS;

const FIGURE_KINDS: readonly (string | undefined)[] = ["number", "age"];
const FIGURE_WIDTH = `calc(${SHORT} / 2)`;
const CELL_INSET = "2 * var(--spacing-pad) + 2 * var(--spacing-hairline)";
const CHIP_INSET = "2 * var(--spacing-pad) + 2 * var(--spacing-hairline)";

const WORD_KINDS: readonly (string | undefined)[] = ["chip", "status"];

function figureWidth(
	column: Pick<TableColumn, "width" | "kind">,
	age: number,
): string | undefined {
	if (column.width !== undefined) return undefined;
	if (column.kind === "age") return `calc(${age}ch + ${CELL_INSET})`;
	return FIGURE_KINDS.includes(column.kind) ? FIGURE_WIDTH : undefined;
}

const characters = (fit: number, kind: string | undefined) =>
	kind === "source"
		? `${fit} * ${MONO_ADVANCE} * var(--text-code)`
		: `${fit}ch`;

const fitted = (length: string, inset: string) =>
	`max(${SHORT}, calc(${length} + ${inset}${CELL_INSET}))`;

function fitWidth(
	column: Partial<Pick<TableColumn, "width" | "kind">>,
	fit: number | undefined,
): string | undefined {
	if (column.width !== undefined || fit === undefined) return undefined;
	if (column.kind === "chip")
		return fit > 0
			? fitted(
					characters(fit, column.kind),
					`${CHIP_INSET} + var(--spacing-dot) + var(--spacing-gap) + `,
				)
			: undefined;
	return groupOf(column.kind) === "words" &&
		fit <= MEASURE_CHARACTERS["measure-short"]
		? fitted(characters(fit, column.kind), "")
		: undefined;
}

/** The characters of a cell's value as the grid draws it, for a column's fit: a chip column's chip label, else a string cell's length (words, a code), and 0 for any other value (a number, a status, a change, an empty cell). */
export function cellCharacters(
	column: TableColumn,
	cell: TableCell | undefined,
): number {
	if (column.kind === "chip") return chipOf(column, cell)?.label.length ?? 0;
	if (typeof cell === "string") return cell.length;
	return 0;
}

/** The width a column asks of the grid: its own, or the short measure for a column of one word (a chip, a status); none shares what the others leave. */
export function columnWidth(
	column: Pick<TableColumn, "width" | "kind">,
): NonNullable<TableColumn["width"]> | undefined {
	if (column.width !== undefined) return column.width;
	return WORD_KINDS.includes(column.kind) ? "measure-short" : undefined;
}

export function columnFloor(
	column: Pick<TableColumn, "label"> &
		Partial<Pick<TableColumn, "width" | "kind">>,
	age: number,
	fit?: number,
): string {
	const figure = figureWidth(column, age);
	const fits = !figure
		? WORD_FITS
		: (column.kind === "age" ? age : MEASURE_CHARACTERS["measure-short"] / 2) -
			HEAD_SPACE;
	const base = figure ?? fitWidth(column, fit) ?? SHORT;
	const word = Math.max(
		0,
		...column.label.split(/\s+/).map((part) => part.length),
	);
	return word > fits
		? `max(${base}, calc(${word + 1}ch + 2 * var(--spacing-pad) + var(--spacing-control)))`
		: base;
}

/** The width a column's cell asks of the grid's `<col>` in place of its class, as a CSS length: its floor (`columnFloor`) where that differs from what the class gives (the short measure for a column of one word), else `undefined`. */
export function columnAsked(
	column: Pick<TableColumn, "label"> &
		Partial<Pick<TableColumn, "width" | "kind">>,
	age: number,
	fit?: number,
): string | undefined {
	if (column.width !== undefined && FRACTION[column.width] !== undefined)
		return undefined;
	const floor = columnFloor(column, age, fit);
	return floor === SHORT ? undefined : floor;
}

export function gridFloor(
	columns: readonly (Pick<TableColumn, "label"> &
		Partial<Pick<TableColumn, "width" | "kind">>)[],
	choosing: boolean,
	acts: number,
	age: number,
	fits: readonly (number | undefined)[] = [],
): string {
	const parts = choosing ? ["var(--spacing-target)"] : [];
	if (acts > 0) parts.push(`var(--spacing-target) * ${acts}`);
	let fractions = 0;
	for (const [at, column] of columns.entries()) {
		const { width } = column;
		const fraction = width === undefined ? undefined : FRACTION[width];
		if (fraction !== undefined) {
			fractions += fraction;
		} else {
			parts.push(columnFloor(column, age, fits[at]));
		}
	}
	const sum = parts.length ? parts.join(" + ") : "0px";
	const left = Number((1 - fractions).toFixed(6));
	return fractions > 0 && left > 0
		? `calc((${sum}) / ${left})`
		: `calc(${sum})`;
}

const COLUMNS_MENU_FROM = 8;

export type ColumnChoice = Readonly<Record<string, boolean>>;

/** Whether a table draws a columns menu. */
export function hideable(
	columns: readonly Pick<TableColumn, "hidden">[],
): boolean {
	return (
		columns.length >= COLUMNS_MENU_FROM ||
		columns.some((column) => column.hidden === true)
	);
}

/** Where a table keeps the viewer's columns: its name, so it stays put as the viewer opens a record under it and when a column is added; a table the app has not given a name is keyed by its columns' keys, sorted, so it still has its own. */
export function columnsKey(
	columns: readonly Pick<TableColumn, "key">[],
	label: string | undefined,
): string {
	if (label !== undefined) return `slotform.table.columns:${label}`;
	let hash = 5381;
	for (const char of columns
		.map((column) => column.key)
		.sort()
		.join(","))
		hash = (hash * 33) ^ char.charCodeAt(0);
	return `slotform.table.columns:#${(hash >>> 0).toString(36)}`;
}

/** Whether the viewer's choice stands apart from the columns' own `hidden`. */
export function columnsChanged(
	columns: readonly Pick<TableColumn, "key" | "hidden">[],
	choice: ColumnChoice,
): boolean {
	return columns.some(
		(column, place) =>
			columnShown(column, place, choice) !== (column.hidden !== true),
	);
}

/** The viewer's choice as stored text holds it; anything that is not a record of booleans is no choice. */
export function parseColumnChoice(raw: string | null): ColumnChoice {
	try {
		const value: unknown = JSON.parse(raw ?? "null");
		if (typeof value !== "object" || value === null || Array.isArray(value))
			return {};
		return Object.fromEntries(
			Object.entries(value).filter(
				(entry): entry is [string, boolean] => typeof entry[1] === "boolean",
			),
		);
	} catch {
		return {};
	}
}

/** Whether the column at `place` stands: the leading column, the row's name, always does. */
export function columnShown(
	column: Pick<TableColumn, "key" | "hidden">,
	place: number,
	choice: ColumnChoice,
): boolean {
	return place === 0 || (choice[column.key] ?? column.hidden !== true);
}

export function visibleColumns<C extends Pick<TableColumn, "key" | "hidden">>(
	columns: readonly C[],
	choice: ColumnChoice,
): readonly C[] {
	return columns.some((column, place) => !columnShown(column, place, choice))
		? columns.filter((column, place) => columnShown(column, place, choice))
		: columns;
}

export interface Cursor {
	row: number;
	column: number;
}

/** The rows a view holds less one, which PageUp and PageDown move by so the row last in view leads the next: `view` and `row` are heights. */
export function pageRows(view: number, row: number): number {
	return row > 0 ? Math.max(1, Math.floor(view / row) - 1) : 1;
}

/** Whether the key moves along the rows (the keys a held Shift extends the ticks along). */
export function alongRows(key: string): boolean {
	return (
		key === "ArrowUp" ||
		key === "ArrowDown" ||
		key === "PageUp" ||
		key === "PageDown"
	);
}

/** Where a grid's key takes the cell cursor, `undefined` for a key that is not a move: the arrows by a cell, Home and End along the row (with Ctrl, to the first and last cell of the grid), PageUp and PageDown by `page` rows. */
export function moveCursor(
	key: string,
	at: Cursor,
	ctrl: boolean,
	bounds: { rows: number; columns: number; page: number },
): Cursor | undefined {
	const { row, column } = at;
	const lastRow = Math.max(bounds.rows - 1, 0);
	const lastColumn = Math.max(bounds.columns - 1, 0);
	switch (key) {
		case "ArrowRight":
			return { row, column: Math.min(column + 1, lastColumn) };
		case "ArrowLeft":
			return { row, column: Math.max(column - 1, 0) };
		case "ArrowDown":
			return { row: Math.min(row + 1, lastRow), column };
		case "ArrowUp":
			return { row: Math.max(row - 1, 0), column };
		case "PageDown":
			return { row: Math.min(row + bounds.page, lastRow), column };
		case "PageUp":
			return { row: Math.max(row - bounds.page, 0), column };
		case "Home":
			return ctrl ? { row: 0, column: 0 } : { row, column: 0 };
		case "End":
			return ctrl
				? { row: lastRow, column: lastColumn }
				: { row, column: lastColumn };
		default:
			return undefined;
	}
}

/** The ids of the rows that can be ticked between two places, either way round and inclusive; a place with no row loaded (a window's page not here yet) is passed over. */
export function rangeIds(
	rows: readonly (TableRecord | undefined)[],
	from: number,
	to: number,
): string[] {
	const ids: string[] = [];
	for (let at = Math.min(from, to); at <= Math.max(from, to); at++) {
		const row = rows[at];
		if (row && row.blocked === undefined) ids.push(row.id);
	}
	return ids;
}

export interface Sort {
	key: string;
	direction: "descending" | "ascending";
}

export function shown(
	column: TableColumn,
	cell: TableCell | undefined,
	age: (moment: string) => string,
): string {
	if (cell === null || cell === undefined) return "";
	if (isChangeCell(cell)) return cell.after ?? "";
	if (typeof cell === "object") return cell.label ?? "";
	if (column.kind === "age") return age(String(cell));
	return String(cell);
}

export function order(
	column: TableColumn,
	cell: TableCell | undefined,
): number | string {
	if (cell === null || cell === undefined) return "";
	if (typeof cell === "number") return finite(cell);
	if (isChangeCell(cell)) return cell.after ?? "";
	if (isStatusFact(cell)) return cell.label ?? cell.tone;
	if (typeof cell === "object") return cell.label;
	if (column.kind === "age") return finite(Date.parse(cell));
	return cell;
}

const finite = (value: number): number | "" =>
	Number.isFinite(value) ? value : "";

const STATUS_SEVERITY: Record<Tone, number> = {
	done: 0,
	active: 1,
	running: 2,
	idle: 3,
	waiting: 4,
	attention: 5,
	failed: 6,
};

export function sorted(
	rows: readonly TableRecord[],
	columns: readonly TableColumn[],
	sort: Sort | undefined,
): readonly TableRecord[] {
	const column = columns.find((c) => c.key === sort?.key);
	if (!sort || !column) return rows;
	const sign = sort.direction === "ascending" ? 1 : -1;
	const collator = formatterFor("collate", undefined, { numeric: true });
	const keyed = rows.map((row) => {
		const cell = row.cells[column.key];
		return { row, cell, key: order(column, cell) };
	});
	keyed.sort((a, b) => {
		const [x, y] = [a.key, b.key];
		if (x === "" || y === "") return x === y ? 0 : x === "" ? 1 : -1;
		if (isStatusFact(a.cell) && isStatusFact(b.cell)) {
			const apart = STATUS_SEVERITY[a.cell.tone] - STATUS_SEVERITY[b.cell.tone];
			if (apart !== 0) return apart * sign;
		}
		if (typeof x === "number" && typeof y === "number") return (x - y) * sign;
		return collator.compare(String(x), String(y)) * sign;
	});
	return keyed.map((each) => each.row);
}

export type ChangeCellKind = Exclude<ChangeKind, "unchanged" | "stale">;

export function isChangeCell(cell: TableCell | undefined): cell is ChangeCell {
	return typeof cell === "object" && cell !== null && "before" in cell;
}

export function chipOf(
	column: Extract<TableColumn, { kind: "chip" }>,
	cell: TableCell | undefined,
): ChipMark | undefined {
	if (typeof cell === "string") return { family: column.family, label: cell };
	if (typeof cell === "object" && cell !== null && "family" in cell)
		return cell;
	return undefined;
}

export function changeKind(cell: ChangeCell): ChangeCellKind | undefined {
	if (cell.before !== null && cell.after !== null) return "changed";
	if (cell.after !== null) return "added";
	if (cell.before !== null) return "removed";
	return undefined;
}

export function changeMeta(
	cell: ChangeCell,
	words: Pick<Words, "added" | "removed">,
): string {
	switch (changeKind(cell)) {
		case "changed":
			return `${cell.before} → ${cell.after}`;
		case "added":
			return `${words.added} ${cell.after}`;
		case "removed":
			return `${words.removed} ${cell.before}`;
		default:
			return "";
	}
}

export const CHANGE_GLYPH: Readonly<Record<ChangeKind, IconName>> = {
	added: "SquarePlus",
	changed: "PencilLine",
	removed: "SquareMinus",
	unchanged: "Equal",
	stale: "History",
};

export function factsOnly(rows: readonly object[]): boolean {
	return (
		rows.length > 0 &&
		rows.every((row) => "label" in row && row.label !== undefined)
	);
}

export const BACK_GLYPH: IconName = "ArrowLeft";

export type MeterLevel = "under" | "near" | "over" | "met";

export function levelOf(
	share: number,
	near: number = METER_NEAR,
	goal = false,
): MeterLevel {
	if (goal) return share >= 1 ? "met" : "under";
	if (share > 1) return "over";
	if (share >= near) return "near";
	return "under";
}

export function stepStateOf(step: number, at: number): StepState {
	if (step < at) return "done";
	if (step === at) return "current";
	return "later";
}

export function stagesShown<T extends { state: string }>(
	steps: readonly T[],
	ended: boolean,
): readonly T[] {
	if (!ended) return steps;
	let last = steps.length;
	while (last > 0 && steps[last - 1]?.state !== "done") last--;
	return steps.slice(0, last);
}

const NAME_LEAD = 3;

export const DIRECTORY_LEAD = 2;

export function pathCut(name: string): {
	stem: string;
	tail: string;
	floor: number;
} {
	const dot = name.lastIndexOf(".");
	const kept = dot > 0 ? name.length - dot + NAME_LEAD : NAME_LEAD * 2;
	const cut =
		name.length - Math.max(0, Math.min(kept, name.length - NAME_LEAD));
	return {
		stem: name.slice(0, cut),
		tail: name.slice(cut),
		floor: Math.min(name.length, NAME_LEAD + 1 + kept),
	};
}

/** The glyph a file row leads with: the file, or whether the viewer has seen it. */
export function glyph(seen: boolean | undefined): IconName {
	if (seen === undefined) return "File";
	return seen ? "CircleCheck" : "Circle";
}

export function split(path: string): [string, string] {
	const slash = path.lastIndexOf("/") + 1;
	return [path.slice(0, slash), path.slice(slash)];
}

/** The direction a column sorts in first: words from A, figures and ages largest and newest first. */
export function firstDirection(
	column: Pick<TableColumn, "kind">,
): Sort["direction"] {
	return FIGURE_KINDS.includes(column.kind) ? "descending" : "ascending";
}

/** The direction opposite to `direction`. */
export const turnedOver = (direction: Sort["direction"]): Sort["direction"] =>
	direction === "ascending" ? "descending" : "ascending";

/** A header pressed again turns its sort over, then off; another column sorts in its first direction. */
export function nextSort(
	sort: Sort | undefined,
	column: Pick<TableColumn, "key" | "kind">,
): Sort | undefined {
	const { key } = column;
	const first = firstDirection(column);
	if (sort?.key !== key) return { key, direction: first };
	return sort.direction === first
		? { key, direction: turnedOver(first) }
		: undefined;
}

/** Whether a column's cells stand at the end of their box: a number's do. */
export const isEnd = (column: TableColumn) => column.kind === "number";

/** Whether a title is the absent word. */
export function isAbsent(
	value: RowTitle | undefined,
): value is { absent: string } {
	return typeof value === "object" && value !== null && "absent" in value;
}

/** Whether a title is a code the row copies: an identifier. */
export function isCopy(
	value: RowTitle | undefined,
): value is { code: string; copy: true } {
	return typeof value === "object" && value !== null && "copy" in value;
}

/** The words a title names, which name the row where it has no label. */
export function titleWords(title: RowTitle): string {
	if (isAbsent(title)) return title.absent;
	if (isStatusFact(title)) return title.label ?? "";
	return partText(title as Parameters<typeof partText>[0]);
}

const keyed = (fact: unknown, ...keys: string[]): boolean =>
	typeof fact === "object" &&
	fact !== null &&
	!Array.isArray(fact) &&
	keys.some((key) => key in fact);

/** Whether a fact is a status: `{ tone, label? }`. */
export const isStatusFact = (fact: unknown): fact is StatusMark =>
	keyed(fact, "tone");

/** Whether a fact is what is wrong: `{ warning }`. */
export const isWarningFact = (fact: unknown): fact is { warning: string } =>
	keyed(fact, "warning");

/** Whether a fact is a chip: `{ family, label }`. */
export const isChipFact = (fact: unknown): fact is ChipMark =>
	keyed(fact, "family") && keyed(fact, "label");

/** Whether a fact is a boolean mark: a `ring` or a `flag`. */
export const isMarkFact = (fact: unknown): fact is RowMark =>
	keyed(fact, "ring", "flag");

/** Whether a boolean mark says a fact: a ring says one only while it holds. */
export function says(mark: RowMark): boolean {
	return !("ring" in mark) || mark.ring;
}

/** Whether a boolean mark draws no words: its glyph stands in the row's end group, its label the name. */
export function wordless(mark: RowMark): boolean {
	return mark.words === false;
}

/** A record head's fact as its key among the facts it stands with: its kind and its words. */
export function factKey<V extends string | null>(fact: RecordFact<V>): string {
	if (typeof fact === "object" && "pick" in fact) return fact.pick.label;
	if (typeof fact === "object" && ("onOpen" in fact || "href" in fact))
		return partText(fact.label);
	if (isStatusFact(fact)) return `${fact.tone} ${fact.label ?? ""}`;
	if (isWarningFact(fact)) return `warning ${fact.warning}`;
	if (isChipFact(fact)) return `${fact.family} ${fact.label}`;
	if (isMarkFact(fact)) return `mark ${fact.label}`;
	if (typeof fact === "object" && "count" in fact)
		return `${fact.count} ${fact.label}`;
	return partText(fact);
}

/** One fact of a line by its kind. */
export type FactPart =
	| { kind: "status"; fact: StatusMark }
	| { kind: "warning"; fact: string }
	| { kind: "chip"; fact: ChipMark }
	| { kind: "mark"; fact: RowMark }
	| { kind: "words"; fact: Run };

/** A list of facts as a line draws it: `facts` in the order given, each by its kind (every status among them, the first leading the line and taking the row's lock after it), and `quiet`, the boolean marks whose words are not drawn, which stand in the row's end group. */
export interface FactParts {
	facts: FactPart[];
	quiet: RowMark[];
}

/** A list of facts by kind. A member that is none of the marks is words (a stand-in too, which a painted list counts as one filler); an absent member and a ring that does not hold say nothing. */
export function splitFacts(facts: readonly unknown[] | undefined): FactParts {
	const parts: FactParts = { facts: [], quiet: [] };
	for (const fact of facts ?? []) {
		if (fact === undefined || fact === null || fact === false) continue;
		if (isStatusFact(fact)) parts.facts.push({ kind: "status", fact });
		else if (isWarningFact(fact))
			parts.facts.push({ kind: "warning", fact: fact.warning });
		else if (isChipFact(fact)) parts.facts.push({ kind: "chip", fact });
		else if (isMarkFact(fact)) {
			if (!says(fact)) continue;
			if (wordless(fact)) parts.quiet.push(fact);
			else parts.facts.push({ kind: "mark", fact });
		} else parts.facts.push({ kind: "words", fact: fact as Run });
	}
	return parts;
}
