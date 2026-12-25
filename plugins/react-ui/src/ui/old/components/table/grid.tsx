import { Field } from "@base-ui/react/field";
import { cn } from "@slotform/ui-core/cn";
import type {
	ColumnWidth,
	DragSource,
	TableColumn,
} from "@slotform/ui-core/descriptors";
import {
	type Chooser,
	cellCharacters,
	columnAsked,
	columnWidth,
	gridFloor,
	isEnd,
	type Sort,
	tickable,
} from "@slotform/ui-core/list-state";
import { PAINT_ROWS } from "@slotform/ui-core/paint";
import { useWords } from "@slotform/ui-core/react/words";
import type { Query } from "@slotform/ui-core/read";
import { CARD, PRESS_WASH } from "@slotform/ui-core/roster/shared";
import {
	TABLE,
	TABLE_CELL,
	tableHead,
	tableHeadLabel,
	tableRow,
} from "@slotform/ui-core/roster/table";
import { sameBy } from "@slotform/ui-core/same-by";
import {
	type ComponentProps,
	type MouseEvent,
	memo,
	type PointerEvent,
	type ReactNode,
	type RefObject,
	use,
	useMemo,
	useRef,
	useState,
} from "react";
import { ageWidest } from "../../../lib/age.ts";
import { PageTitle } from "../../../lib/container.ts";
import {
	draggedLabel,
	press,
	useDrop,
	useTouchHold,
} from "../../../lib/drag.ts";
import { MoreRow } from "../../../lib/more.tsx";
import { navigate } from "../../../lib/navigate.ts";
import { type Edge, edgeOf, type Movable } from "../../../lib/reorder.ts";
import type { VarStyle } from "../../../lib/style.ts";
import { Window } from "../../../lib/window.tsx";
import { Icon } from "../../atoms/icon/index.tsx";
import { HeldCheckbox } from "../../atoms/switch/checkbox.tsx";
import { Turn } from "../../atoms/turn.tsx";
import {
	ActsCell,
	CELL_END,
	Cell,
	carried,
	type Entry,
	FORM,
	frozenEdge,
	LeadCell,
	nameOf,
	PaintedRow,
	pinned,
	placeOf,
	RING,
	type RowActions,
	SELECT,
	type Side,
	TICK_BOX,
	TickCell,
	WASH,
} from "./cell.tsx";
import { cellIn, useCursor } from "./cursor.ts";

const BOX = "flex flex-col isolate";
const BODY_ROWS = "[&>tr:last-child]:border-b-0";
const SCROLLS = "overflow-x-auto scroll-ps-(--container-measure-short)";
const SCROLLS_TICKED =
	"overflow-x-auto scroll-ps-[calc(var(--container-measure-short)+var(--spacing-target))]";
const SCROLLS_END = "scroll-pe-[calc(var(--spacing-target)*var(--acts))]";
const GRID = "w-full table-fixed";
const HEAD_CELL = "p-0 font-normal";
const HEAD_FLOOR = "min-h-control";
const HEAD = "flex items-center gap-gap min-w-0";
const LABEL = "min-w-0 line-clamp-2 wrap-break-word";
const SORT = cn(
	"group/sort flex items-center w-full min-w-0",
	PRESS_WASH,
	RING,
);
const GLYPH_SORTED = "flex shrink-0 text-ink-body";
const GLYPH_HINT =
	"invisible flex shrink-0 text-ink-meta group-hover/sort:visible group-focus-visible/sort:visible";
const TICK_WIDTH = "w-target";
const ROW = "group/row";

const WIDTH: Record<ColumnWidth, string> = {
	"measure-short": "w-measure-short",
	"1/4": "w-1/4",
};

interface Layout {
	columns: readonly TableColumn[];
	ticks: boolean;
	acts: number;
	fits: readonly (number | undefined)[];
}

function Cols(props: Layout) {
	return (
		<colgroup>
			{props.ticks ? <col className={TICK_WIDTH} /> : null}
			{props.columns.map((column, at) => {
				const asked = columnAsked(column, ageWidest(), props.fits[at]);
				const width = columnWidth(column);
				return (
					<col
						key={column.key}
						className={width && !asked ? WIDTH[width] : undefined}
						style={asked ? { width: asked } : undefined}
					/>
				);
			})}
			{props.acts > 0 ? (
				<col style={{ width: `calc(var(--spacing-target) * ${props.acts})` }} />
			) : null}
		</colgroup>
	);
}

function Scaffold(props: {
	layout: Layout;
	box?: RefObject<HTMLDivElement | null>;
	hidden?: boolean;
	table?: ComponentProps<"table">;
	children: ReactNode;
}) {
	const { layout } = props;
	const { columns, ticks, acts, fits } = layout;
	const actsWide: VarStyle | undefined =
		acts > 0 ? { "--acts": acts } : undefined;
	return (
		<div
			ref={props.box}
			aria-hidden={props.hidden}
			className={cn(
				CARD,
				BOX,
				ticks ? SCROLLS_TICKED : SCROLLS,
				acts > 0 && SCROLLS_END,
			)}
			style={actsWide}
		>
			<table
				// biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: a table whose keyboard is a cell cursor is the WAI-ARIA grid
				role="grid"
				{...props.table}
				style={{ minWidth: gridFloor(columns, ticks, acts, ageWidest(), fits) }}
				className={cn(TABLE, GRID)}
			>
				<Cols {...layout} />
				{props.children}
			</table>
		</div>
	);
}

function HeadCell(props: {
	column: TableColumn;
	sort: Sort | undefined;
	side?: Side;
	onSort: () => void;
}) {
	const { column, side } = props;
	const end = isEnd(column);
	const direction =
		props.sort?.key === column.key ? props.sort.direction : undefined;
	const edge = side && frozenEdge(side);
	const label = (
		<span
			className={cn(
				tableHeadLabel({ sort: direction ? "sorted" : "none" }),
				LABEL,
			)}
		>
			{column.label}
		</span>
	);
	const glyph = direction ? (
		<span className={GLYPH_SORTED}>
			<Turn
				name="ArrowDown"
				fit="meta"
				turned={direction === "ascending"}
				by="half"
			/>
		</span>
	) : (
		<span className={GLYPH_HINT}>
			<Icon name="ArrowUpDown" fit="meta" />
		</span>
	);
	const before = end ? glyph : null;
	const after = end ? null : glyph;
	const sortOrder = direction ?? "none";
	const head = column.sortable ? (
		<button
			type="button"
			onClick={props.onSort}
			className={cn(
				tableHead({ state: "rest" }),
				HEAD_FLOOR,
				edge,
				SORT,
				end && CELL_END,
			)}
		>
			{before}
			{label}
			{after}
		</button>
	) : (
		<div className={cn(TABLE_CELL, HEAD_FLOOR, edge, HEAD, end && CELL_END)}>
			{label}
		</div>
	);
	return (
		<th
			scope="col"
			aria-sort={column.sortable ? sortOrder : undefined}
			className={cn(
				HEAD_CELL,
				end ? "text-end" : "text-start",
				side && pinned(side),
			)}
		>
			{head}
		</th>
	);
}

const Row = memo(function Row(props: {
	row: Entry;
	index: number;
	columns: readonly TableColumn[];
	lead: Side;
	ticks: boolean;
	chosen: boolean;
	current: boolean;
	ticked: boolean;
	opens: boolean;
	cursor: number;
	hasAct: boolean;
	menu: boolean;
	kind: string | undefined;
	movable: Movable | undefined;
	edge: Edge | undefined;
	actions: RowActions;
}) {
	const { row, columns, ticks, cursor, actions } = props;
	const { mark, over } = useDrop(row.drop, row.href);
	const chosen = props.chosen || over || props.ticked;
	const look = { chosen, opens: props.opens };
	const wash = WASH[chosen ? "chosen" : "rest"];
	const name = nameOf(columns, row);
	const shift = ticks ? 1 : 0;
	const [first, ...rest] = columns;
	const actsAt = columns.length + shift;
	return (
		<tr
			aria-rowindex={props.index + 2}
			aria-selected={props.chosen || props.ticked || undefined}
			aria-current={props.current ? "true" : undefined}
			onClick={(event) => actions.click(event, row)}
			{...mark}
			className={cn(
				tableRow({ state: chosen ? "selected" : "rest" }),
				ROW,
				props.opens && wash.press,
				wash.active,
			)}
		>
			{ticks ? (
				<TickCell
					row={row}
					place={0}
					here={cursor === 0}
					name={name}
					ticked={props.ticked}
					current={props.current}
					look={look}
					actions={actions}
				/>
			) : null}
			{first ? (
				<LeadCell
					row={row}
					place={shift}
					here={cursor === shift}
					column={first}
					name={name}
					side={props.lead}
					current={props.current && !ticks}
					look={look}
				/>
			) : null}
			{rest.map((column, at) => (
				<Cell
					key={column.key}
					row={row}
					place={shift + at + 1}
					here={cursor === shift + at + 1}
					column={column}
				/>
			))}
			{props.hasAct || props.menu ? (
				<ActsCell
					row={row}
					place={actsAt}
					here={cursor === actsAt}
					name={name}
					look={look}
					hasAct={props.hasAct}
					menu={props.menu}
					kind={props.kind}
					movable={props.movable}
					edge={props.edge}
					actions={actions}
				/>
			) : null}
		</tr>
	);
}, sameBy("row"));

function MorePage(props: { layout: Layout; lead: Side }) {
	const { columns, ticks, acts } = props.layout;
	return (
		<Scaffold layout={props.layout} hidden>
			<tbody className={BODY_ROWS}>
				{Array.from({ length: PAINT_ROWS }, (_, index) => (
					<PaintedRow
						key={index}
						index={index}
						columns={columns}
						lead={props.lead}
						ticks={ticks}
						acts={acts > 0}
					/>
				))}
			</tbody>
		</Scaffold>
	);
}

export function Grid(props: {
	columns: readonly TableColumn[];
	rows: readonly (Entry | undefined)[];
	sort: Sort | undefined;
	onSort: (column: TableColumn) => void;
	selected: string | undefined;
	current: string | undefined;
	chooser: Chooser | undefined;
	onRange: ((indices: readonly number[]) => void) | undefined;
	onOpen: ((id: string) => void) | undefined;
	painted: boolean;
	busy: boolean;
	more: Query<unknown> | undefined;
	label: string | undefined;
	drag: DragSource | undefined;
	movable: Movable | undefined;
	hasAct: boolean;
	menu: boolean;
}) {
	const { columns, rows, painted, chooser } = props;
	useTouchHold(props.drag !== undefined || props.movable !== undefined);
	const words = useWords();
	const title = use(PageTitle);
	const frame = useRef<HTMLDivElement>(null);
	const body = useRef<HTMLTableSectionElement>(null);
	const ticks = chooser !== undefined;
	const acting = props.hasAct || props.menu;
	const lead: Side = ticks ? "after-tick" : "lead";
	const opens = props.onOpen !== undefined;
	const open = (row: Entry) => {
		if (props.onOpen) props.onOpen(row.id);
		else if (row.href !== undefined) navigate(row.href);
	};
	const cursor = useCursor({
		frame,
		rows,
		columns,
		ticks,
		acting,
		chooser,
		movable: props.movable,
		opens,
		open,
	});
	const fits = useMemo(() => {
		const loaded = painted ? [] : rows.filter((row) => row !== undefined);
		if (loaded.length === 0) return [];
		return columns.map((column) =>
			Math.max(
				...loaded.map((row) => cellCharacters(column, row.cells[column.key])),
			),
		);
	}, [columns, rows, painted]);
	const layout: Layout = {
		columns,
		ticks,
		acts: (props.hasAct ? 1 : 0) + (props.menu ? 1 : 0),
		fits,
	};

	const dragged = (id: string) => carried(props.drag?.kind ?? "", chooser, id);
	const onPointerDown = (event: PointerEvent) => {
		if (!props.drag && !props.movable) return;
		const cell = cellIn(frame, event.target);
		if (!cell || cell.matches(SELECT.controls)) return;
		const id = placeOf(cell).id ?? "";
		press(event, () => {
			const record = rows.find((one) => one?.id === id);
			if (!record) return undefined;
			const ticked =
				chooser?.ticked(id) === true && record.blocked === undefined;
			const count = ticked ? (chooser?.count ?? 1) : 1;
			return {
				drag: props.drag && dragged(id),
				label: draggedLabel(words, nameOf(columns, record), count),
				reorder:
					props.movable && count <= 1 ? { id, ...props.movable } : undefined,
			};
		});
	};
	const click = (event: MouseEvent, row: Entry) => {
		cursor.endRun();
		const { target } = event;
		if (
			!(target instanceof HTMLElement) ||
			!event.currentTarget.contains(target)
		)
			return;
		if (target.closest(`${SELECT.controls}, a`)) return;
		if (opens || row.href !== undefined) open(row);
	};
	const latest = useRef({ click, tick: cursor.tick, dragged });
	latest.current = { click, tick: cursor.tick, dragged };
	const [actions] = useState<RowActions>(() => ({
		click: (event, row) => latest.current.click(event, row),
		tick: (row, on) => latest.current.tick(row, on),
		dragged: (id) => latest.current.dragged(id),
	}));
	const reach = tickable(rows.filter((one) => one !== undefined)).length > 0;
	const [first, ...rest] = columns;

	const keyAt = (index: number) =>
		painted ? index : (rows[index]?.id ?? `~${index}`);
	const rowAt = (index: number) => {
		const row = rows[index];
		if (painted || !row)
			return (
				<PaintedRow
					key={keyAt(index)}
					index={index}
					columns={columns}
					lead={lead}
					ticks={ticks}
					acts={acting}
				/>
			);
		return (
			<Row
				key={row.id}
				row={row}
				index={index}
				columns={columns}
				lead={lead}
				ticks={ticks}
				chosen={row.id === props.selected}
				current={row.id === props.current}
				ticked={chooser?.ticked(row.id) ?? false}
				opens={opens || row.href !== undefined}
				cursor={index === cursor.at.row ? cursor.at.column : -1}
				hasAct={props.hasAct}
				menu={props.menu}
				kind={props.drag?.kind}
				movable={props.movable}
				edge={props.movable ? edgeOf(index, rows.length) : undefined}
				actions={actions}
			/>
		);
	};

	const table: ComponentProps<"table"> = {
		"aria-label": props.label,
		"aria-labelledby": props.label ? undefined : title,
		"aria-busy": props.busy || undefined,
		"aria-rowcount": rows.length + 1,
		onFocus: cursor.onFocus,
		onKeyDown: cursor.onKeyDown,
		onPointerDown,
		onDragStart:
			props.drag || props.movable
				? (event) => event.preventDefault()
				: undefined,
	};
	const tickHead = chooser ? (
		<th scope="col" className={cn(HEAD_CELL, pinned("tick"))}>
			<div className={cn(TICK_BOX, HEAD_FLOOR, frozenEdge("tick"))}>
				<Field.Root disabled={!reach}>
					<HeldCheckbox
						checked={chooser.head}
						onChange={() => chooser.toggleAll()}
						label={words.chooseAll}
					/>
				</Field.Root>
			</div>
		</th>
	) : null;
	const leadHead = first ? (
		<HeadCell
			column={first}
			sort={props.sort}
			side={lead}
			onSort={() => props.onSort(first)}
		/>
	) : null;
	const actsHead = acting ? (
		<th scope="col" className={cn(HEAD_CELL, pinned("acts"))}>
			<div className={cn(HEAD_FLOOR, frozenEdge("acts"))}>
				<span className="sr-only">{words.actions}</span>
			</div>
		</th>
	) : null;
	const moreRow = props.more ? (
		<MoreRow
			read={props.more}
			empty={rows.length === 0}
			paint={() => <MorePage layout={layout} lead={lead} />}
		/>
	) : null;

	return (
		<div className={FORM}>
			<Scaffold layout={layout} box={frame} table={table}>
				<thead>
					<tr aria-rowindex={1} className={tableRow({ state: "rest" })}>
						{tickHead}
						{leadHead}
						{rest.map((column) => (
							<HeadCell
								key={column.key}
								column={column}
								sort={props.sort}
								onSort={() => props.onSort(column)}
							/>
						))}
						{actsHead}
					</tr>
				</thead>
				<tbody ref={body} className={BODY_ROWS}>
					<Window
						box={body}
						keep={cursor.at.row}
						spacer="tr"
						count={rows.length}
						keyOf={keyAt}
						row={rowAt}
						onRange={props.onRange}
					/>
				</tbody>
			</Scaffold>
			{moreRow}
		</div>
	);
}
