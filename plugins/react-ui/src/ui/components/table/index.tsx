import { Field } from "@base-ui/react/field";
import { cn } from "@slotform/ui-core/cn";
import type {
	CellValue,
	ChangeKind,
	ChoiceRegions,
	ColumnWidth,
	Dragged,
	DragSource,
	Fact,
	IconLinkAct,
	Reorder,
	StatusMark,
	TableCell,
	TableChoice,
	TableColumn,
	TablePick,
	TableRowRegions,
} from "@slotform/ui-core/descriptors";
import { stepOf } from "@slotform/ui-core/drag";
import { formatterFor } from "@slotform/ui-core/format";
import {
	alongRows,
	type Chooser,
	type Cursor,
	cellCharacters,
	cellEdit,
	cellLocked,
	changeKind,
	changeMeta,
	chipOf,
	chooseReason,
	columnAsked,
	columnWidth,
	firstDirection,
	gridFloor,
	hideable,
	idsChooser,
	isChangeCell,
	isEnd,
	isPick,
	isStatusFact,
	isTouchSplit,
	moveCursor,
	nextSort,
	pageRows,
	pickChooser,
	rangeIds,
	type Sort,
	shown as shownWith,
	sorted,
	type TableRecord,
	tableRecords,
	tickable,
	touchFacts,
	touchNamed,
	turnedOver,
} from "@slotform/ui-core/list-state";
import { PAINT_ROWS, painting } from "@slotform/ui-core/paint";
import { useClock } from "@slotform/ui-core/react/clock";
import { useCollection, useWindow } from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import {
	type Datum,
	isRead,
	pagesOf,
	placeholderData,
	type Read,
	readKey,
	sameQuery,
	windowOf,
} from "@slotform/ui-core/read";
import { ROW_ACTS, ROW_CURRENT_BAR } from "@slotform/ui-core/roster/row";
import {
	CARD,
	FIGURES,
	PRESS_WASH,
	text,
} from "@slotform/ui-core/roster/shared";
import {
	TABLE,
	TABLE_CELL,
	TABLE_CHANGE,
	TABLE_FROZEN,
	TABLE_NAME,
	tableChangeValue,
	tableFrozenCell,
	tableHead,
	tableHeadLabel,
	tableRow,
} from "@slotform/ui-core/roster/table";
import { textStrong } from "@slotform/ui-core/roster/text";
import { sameBy } from "@slotform/ui-core/same-by";
import { pagesCovering } from "@slotform/ui-core/window";
import {
	type FocusEvent,
	type KeyboardEvent,
	type MouseEvent,
	memo,
	type PointerEvent,
	type ReactNode,
	use,
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { ChipBase } from "../../atoms/chip/base.tsx";
import { Icon } from "../../atoms/icon/index.tsx";
import { LockMark } from "../../atoms/row/lock.tsx";
import { WarningMark } from "../../atoms/row/marks.tsx";
import { SheetCard } from "../../atoms/section/card.tsx";
import { StatusBase } from "../../atoms/status/base.tsx";
import { ChangeMark } from "../../atoms/status/change.tsx";
import { HeldCheckbox } from "../../atoms/switch/checkbox.tsx";
import { Turn } from "../../atoms/turn.tsx";
import type { IconAct, MenuEntry } from "../../lib/act.ts";
import { age, ageWidest } from "../../lib/age.ts";
import type { Closed } from "../../lib/closed.ts";
import { useColumns } from "../../lib/columns.ts";
import { PageTitle } from "../../lib/container.ts";
import {
	draggedLabel,
	press,
	useDrop,
	useOffers,
	useTouchHold,
} from "../../lib/drag.ts";
import type { Empty } from "../../lib/empty.tsx";
import type { CellFit } from "../../lib/field.ts";
import { useTouch } from "../../lib/media.ts";
import { MoreRow } from "../../lib/more.tsx";
import { follow, navigate } from "../../lib/navigate.ts";
import { NOOP } from "../../lib/noop.ts";
import { Painted } from "../../lib/paint.tsx";
import { FrameBody, FrameLine, stillOf } from "../../lib/read.tsx";
import {
	type Edge,
	edgeOf,
	type Movable,
	movesOf,
	stepKey,
	useMovable,
} from "../../lib/reorder.ts";
import type { VarStyle } from "../../lib/style.ts";
import { Scroller, Window } from "../../lib/window.tsx";
import { IconActFace } from "../button/face.tsx";
import { HeldInput } from "../input/base.tsx";
import { MenuBase } from "../menu/base.tsx";
import { HeldPicker } from "../picker/base.tsx";
import type { RowItem } from "../section/index.tsx";
import { Rows } from "../section/rows.tsx";
import { ColumnsMenu } from "./columns.tsx";

const FORM = "flex flex-col grow";
const BOX = "flex flex-col isolate";
const BODY_ROWS = "[&>tr:last-child]:border-b-0";
const SCROLLS = "overflow-x-auto scroll-ps-(--container-measure-short)";
const SCROLLS_TICKED =
	"overflow-x-auto scroll-ps-[calc(var(--container-measure-short)+var(--spacing-target))]";
const GRID = "w-full table-fixed";
const HEAD_CELL = "p-0 font-normal";
const START = "text-start";
const END = "text-end";
const FROZEN = "sticky z-1";
const FROZEN_AT = "left-0";
const FROZEN_AFTER_TICK = "left-target";
const FROZEN_END = "right-0";
const SCROLLS_END = "scroll-pe-[calc(var(--spacing-target)*var(--acts))]";
const ACT_REGION =
	"flex shrink-0 items-center justify-center w-target group-hover/row:*:text-ink-body group-focus-within/row:*:text-ink-body";
const ACTS_LINE = "flex items-center h-line-body";
const TICK_WIDTH = "w-target";
const TICK_BOX = "flex items-center justify-center";
const FLOOR = "min-h-row";
const TALL = "min-h-[calc(var(--spacing-row)+var(--leading-meta))]";
const HEAD_FLOOR = "min-h-control";
const REASON_STACK = "flex flex-col min-w-0";
const SORT = cn(
	"group/sort flex items-center w-full min-w-0",
	PRESS_WASH,
	"in-data-[modality=keyboard]:focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
);
const HEAD = "flex items-center gap-gap min-w-0";
const LABEL = "min-w-0 line-clamp-2 wrap-break-word";
const GLYPH_SORTED = "flex shrink-0 text-ink-body";
const GLYPH_HINT =
	"invisible flex shrink-0 text-ink-meta group-hover/sort:visible group-focus-visible/sort:visible";
const BODY_CELL = cn(
	FIGURES,
	"p-0 in-data-[modality=keyboard]:focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
);
const CELL = "flex items-center gap-gap min-w-0";
const CELL_END = "justify-end";
const VALUE = "truncate";
const WRAP = "break-words hyphens-auto";
const CHANGE = "flex items-center min-w-0";
const CHANGE_WRAP = cn("flex-1 basis-0 min-w-0", WRAP);
const CHANGE_LEAD = "flex items-start min-w-0";
const MARK_LINE = "flex shrink-0 items-center h-line-body";
const ROW = "group/row";
const ROW_CHOSEN_PRESS = "hover:bg-wash-selected-hover active:bg-wash-press";
const FROZEN_PRESS =
	"group-hover/row:bg-wash-hover group-active/row:bg-wash-press";
const FROZEN_CHOSEN_PRESS =
	"group-hover/row:bg-wash-selected-hover group-active/row:bg-wash-press";
const ROW_ACTIVE = "has-[:focus-visible]:bg-wash-hover";
const ROW_CHOSEN_ACTIVE = "has-[:focus-visible]:bg-wash-selected-hover";
const FROZEN_ACTIVE = "group-has-[:focus-visible]/row:bg-wash-hover";
const FROZEN_CHOSEN_ACTIVE =
	"group-has-[:focus-visible]/row:bg-wash-selected-hover";
const BAR = "flex items-center justify-end";
const COUNT = "me-auto tabular-nums";
const TOTAL = formatterFor("number");

const WIDTH: Record<ColumnWidth, string> = {
	"measure-short": "w-measure-short",
	"1/4": "w-1/4",
};

interface TableBase<T, Q> extends Closed {
	items: Datum<readonly T[]> | Read<readonly T[], Q>;
	columns: readonly TableColumn<T>[];
	row: RowRegions<T, Q>;
	drag?: DragSource;
	empty?: Empty;
	reorder?: Reorder;
	label?: string;
	selected?: string;
	current?: string;
}

type Chooses<T, Q> =
	| { choose?: undefined }
	| {
			choose: TableChoice<T> | TablePick<T, Q>;
	  };

interface Reads {
	onOpen?: (id: string) => void;
	onEdit?: never;
}

interface Edits {
	onOpen: (id: string) => void;
	onEdit?: (id: string, key: string, value: CellValue) => unknown;
}

/** The Table's row regions: ui-core's, whose `act` and `more` the platform widens with the `sheet` an act may open. */
export type RowRegions<T, Q = unknown> = Omit<
	TableRowRegions<T, Q>,
	"act" | "more"
> & {
	act?: (item: T) => IconAct | IconLinkAct | undefined;
	more?: (item: T) => readonly MenuEntry[] | undefined;
};

/** Records in columns, from items. */
export type TableProps<T = unknown, Q = unknown> = TableBase<T, Q> &
	Chooses<T, Q> &
	(Reads | Edits);

function shown(column: TableColumn, cell: TableCell | undefined): string {
	return shownWith(column, cell, age);
}

const inEdit = (target: HTMLElement) => target instanceof HTMLInputElement;

function editOf(
	columns: readonly TableColumn[],
	at: number,
	edits: boolean,
	row: TableRecord,
) {
	const column = columns[at];
	return column ? cellEdit(column, at === 0, edits, row) : undefined;
}

/** Where the density is desktop a grid: a header of sortable acts (the table sorts in its own state: newest or largest first, then turned over, then off) over one row per record, its leading cell the record's name (its row's change mark, when it has one, ahead of it and its warning after it); a `chip` column draws each cell on the column's `family`, or on its own where the cell returns `{ label, family }`; its columns never squeeze below the short measure (the grid stands at least `gridFloor` wide) and, when its column is narrower, the grid scrolls sideways on every pointer under its frozen leading column. */
export function Table<T, Q = unknown>(props: TableProps<T, Q>) {
	const { selected, current, onOpen, onEdit, choose } = props;
	const rootBox = useRef<HTMLDivElement | null>(null);
	const wide = !useTouch();
	const scroll = use(Scroller);
	const [picked, setSort] = useState<Sort>();
	const {
		shown: visible,
		choice,
		toggle,
		reset,
	} = useColumns(props.columns, props.label);
	const sort =
		picked && visible.some((column) => column.key === picked.key)
			? picked
			: undefined;
	const sorting = isRead(props.items) ? props.items.sorting : undefined;
	const items$ = useMemo<Datum<readonly T[]>>(
		() =>
			sorting && sort
				? (sorting.by({
						column: sort.key,
						direction: sort.direction === "ascending" ? "asc" : "desc",
					}) as Datum<readonly T[]>)
				: props.items,
		[props.items, sorting, sort],
	);
	const windowRead = windowOf(items$);
	const columns = useMemo(() => {
		const keep = sorting?.columns ?? (windowRead ? [] : undefined);
		return keep
			? visible.map((column) =>
					column.sortable && !keep.includes(column.key)
						? { ...column, sortable: false }
						: column,
				)
			: visible;
	}, [visible, sorting, windowRead]);
	const regions = props.row as unknown as TableRowRegions<T, Q>;
	const { drawn, frame } = useCollection(items$);
	const view = useWindow(windowRead);
	const virtual = windowRead !== undefined && scroll !== null && wide;
	const painted = virtual ? view === undefined : drawn.painted;
	const loaded: readonly T[] = painted
		? Array.from({ length: PAINT_ROWS }, () => drawn.value as T)
		: (drawn.value as readonly T[]);
	const made = painted
		? tableRecords(loaded, columns, regions, props.choose, true)
		: virtual && view
			? placed(
					view.rows as readonly T[],
					view.total,
					columns,
					regions,
					props.choose,
				)
			: tableRecords(loaded, columns, regions, props.choose);
	const arranged: readonly (TableRecord | undefined)[] =
		painted || virtual || sorting
			? made
			: sorted(made as TableRecord[], columns, sort);
	const { rows: records, movable } = useMovable({
		reorder: props.reorder,
		on: !painted && sort === undefined,
		source: virtual ? view?.rows : drawn.value,
		rows: arranged,
		idOf: recordId,
		box: rootBox,
	});
	const standing = records.filter(
		(one): one is TableRecord => one !== undefined,
	);
	const more = painted ? undefined : pagesOf(items$);
	const query = more?.query as Q | undefined;
	const total = view && windowRead ? view.total : undefined;
	const chooser: Chooser | undefined = !choose
		? undefined
		: isPick(choose)
			? pickChooser(standing, choose.picked, choose.onPick, { query, total })
			: idsChooser(standing, choose.chosen, choose.onChange);
	const key = readKey(items$);
	const last = useRef(key);
	useEffect(() => {
		if (
			choose &&
			isPick(choose) &&
			"query" in choose.picked &&
			!sameQuery(choose.picked.query, query)
		) {
			choose.onPick({ ids: [] });
		}
	});
	useLayoutEffect(() => {
		if (last.current === key) return;
		last.current = key;
		scroll?.holder.current?.scrollTo({ top: 0 });
	}, [key, scroll]);
	const onRange = useCallback(
		(indices: readonly number[]) => {
			if (!view) return;
			view.ensure(pagesCovering(indices, view.size, view.total)).catch(NOOP);
		},
		[view],
	);
	const blank = more
		? tableRecords(
				[placeholderData() as T],
				columns,
				regions,
				props.choose,
				true,
			)[0]
		: undefined;
	const offered = useOffers(props.drag?.kind, OFFER).length > 0;
	const menu = props.row.more !== undefined || movable !== undefined || offered;
	let form: ReactNode;
	if (wide) {
		form = (
			<Grid
				columns={columns}
				rows={records}
				sort={sort}
				onSort={(column) => setSort((current) => nextSort(current, column))}
				selected={selected}
				chooser={chooser}
				current={current}
				onOpen={onOpen}
				onEdit={onEdit}
				painted={painted}
				busy={frame.holds && frame.shape === "waiting"}
				more={virtual ? undefined : more}
				onRange={virtual ? onRange : undefined}
				label={props.label}
				drag={props.drag}
				movable={movable}
				hasAct={props.row.act !== undefined}
				menu={menu}
			/>
		);
	} else {
		const list = (
			<Phone
				columns={columns}
				rows={standing}
				sort={sort}
				onSort={setSort}
				selected={selected}
				onOpen={onOpen}
				chooser={chooser}
				current={current}
				painted={painted}
				more={more}
				blank={blank}
				drag={props.drag}
				movable={movable}
				warns={props.row.warning !== undefined}
				links={props.row.href !== undefined}
				changes={props.row.change !== undefined}
			/>
		);
		form = props.label ? (
			// biome-ignore lint/a11y/useSemanticElements: a named list of rows, not a form's controls
			<div className={FORM} role="group" aria-label={props.label}>
				{list}
			</div>
		) : (
			<div className={FORM}>{list}</div>
		);
	}
	return (
		<div
			ref={rootBox}
			data-wide=""
			data-still={stillOf(frame)}
			className={FORM}
		>
			<FrameBody frame={frame} empty={props.empty}>
				<FrameLine frame={frame} />
				{wide && (hideable(props.columns) || total !== undefined) ? (
					<div className={BAR}>
						{total === undefined ? null : (
							<span className={cn(text({ role: "meta" }), COUNT)}>
								{TOTAL.format(total)}
							</span>
						)}
						{hideable(props.columns) ? (
							<ColumnsMenu
								columns={props.columns}
								choice={choice}
								onToggle={toggle}
								onReset={reset}
							/>
						) : null}
					</div>
				) : null}
				{form}
			</FrameBody>
		</div>
	);
}

const OFFER = (): Dragged => ({ kind: "", picked: { ids: [] } });

const recordId = (record: TableRecord | undefined) => record?.id;

function placed<T>(
	rows: readonly T[],
	total: number,
	columns: readonly TableColumn<T>[],
	row: TableRowRegions<T>,
	choose: ChoiceRegions<T> | undefined,
): (TableRecord | undefined)[] {
	const at: number[] = [];
	const items: T[] = [];
	rows.forEach((item, index) => {
		at.push(index);
		items.push(item);
	});
	const records = new Array<TableRecord | undefined>(total);
	tableRecords(items, columns, row, choose).forEach((record, k) => {
		records[at[k] as number] = record;
	});
	return records;
}

interface GridActions {
	start: (row: string, column: number) => void;
	edit: (row: TableRecord, column: TableColumn, value: CellValue) => unknown;
	click: (event: MouseEvent, row: TableRecord) => void;
	tick: (row: TableRecord, on: boolean) => void;
	dragged: (id: string) => Dragged;
}

type Editing = "started" | "entered";

const Row = memo(function Row(props: {
	row: TableRecord;
	index: number;
	columns: readonly TableColumn[];
	chosen: boolean;
	choosing: boolean;
	current: boolean;
	ticked: boolean;
	opens: boolean;
	edits: boolean;
	cursor: number;
	editing: Editing | undefined;
	hasAct: boolean;
	menu: boolean;
	kind: string | undefined;
	movable: Movable | undefined;
	edge: Edge | undefined;
	actions: GridActions;
}) {
	const { row, index, columns, choosing, opens, actions } = props;
	const { mark, over } = useDrop(row.drop, row.href);
	const chosen = props.chosen || over || props.ticked;
	const lead = columns[0];
	const name = lead ? shown(lead, row.cells[lead.key]) : "";
	const shift = choosing ? 1 : 0;
	const reason = chooseReason(row);
	return (
		<tr
			aria-rowindex={index + 2}
			aria-selected={props.chosen || props.ticked || undefined}
			aria-current={props.current ? "true" : undefined}
			onClick={(event) => actions.click(event, row)}
			{...mark}
			className={cn(
				tableRow({ state: chosen ? "selected" : "rest" }),
				ROW,
				opens && (chosen ? ROW_CHOSEN_PRESS : PRESS_WASH),
				chosen ? ROW_CHOSEN_ACTIVE : ROW_ACTIVE,
			)}
		>
			{choosing ? (
				<TickCell
					row={row}
					name={name}
					ticked={props.ticked}
					tall={reason !== undefined}
					current={props.current}
					chosen={chosen}
					opens={opens}
					here={props.cursor === 0}
					actions={actions}
				/>
			) : null}
			{columns.map((column, place) => (
				<Cell
					key={column.key}
					row={row}
					column={column}
					place={place + shift}
					leading={place === 0}
					cell={row.cells[column.key]}
					control={editOf(columns, place, props.edits, row)}
					locked={cellLocked(column, place === 0, props.edits, row)}
					frozen={place === 0}
					shifted={choosing}
					current={props.current && place === 0 && !choosing}
					reason={reason}
					chosen={chosen}
					opens={opens}
					here={props.cursor === place + shift}
					editing={props.cursor === place + shift ? props.editing : undefined}
					actions={actions}
				/>
			))}
			{props.hasAct || props.menu ? (
				<ActsCell
					row={row}
					name={name}
					place={columns.length + shift}
					here={props.cursor === columns.length + shift}
					chosen={chosen}
					opens={opens}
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

function TickCell(props: {
	row: TableRecord;
	name: string;
	ticked: boolean;
	current: boolean;
	tall: boolean;
	chosen: boolean;
	opens: boolean;
	here: boolean;
	actions: GridActions;
}) {
	const { row, actions } = props;
	const box = cn(TICK_BOX, props.tall ? TALL : FLOOR);
	const cell = cn(
		BODY_CELL,
		TABLE_FROZEN,
		FROZEN,
		FROZEN_AT,
		props.current && ROW_CURRENT_BAR,
		tableFrozenCell({ state: props.chosen ? "selected" : "rest" }),
		props.opens && (props.chosen ? FROZEN_CHOSEN_PRESS : FROZEN_PRESS),
		props.chosen ? FROZEN_CHOSEN_ACTIVE : FROZEN_ACTIVE,
	);
	return (
		<td
			data-row={row.id}
			data-column={0}
			data-choose=""
			tabIndex={props.here ? 0 : -1}
			className={cell}
		>
			{/* biome-ignore lint/a11y/noLabelWithoutControl: the Checkbox inside is its control */}
			<label className={box}>
				<Field.Root disabled={row.blocked !== undefined}>
					<HeldCheckbox
						tabIndex={-1}
						target={{}}
						checked={props.ticked}
						onChange={(on) => actions.tick(row, on)}
						label={props.name}
					/>
				</Field.Root>
			</label>
		</td>
	);
}

function ActsCell(props: {
	row: TableRecord;
	name: string;
	place: number;
	here: boolean;
	chosen: boolean;
	opens: boolean;
	hasAct: boolean;
	menu: boolean;
	kind: string | undefined;
	movable: Movable | undefined;
	edge: Edge | undefined;
	actions: GridActions;
}) {
	const { row, actions } = props;
	const words = useWords();
	const offers = useOffers(props.kind, () => actions.dragged(row.id));
	const moves = props.movable
		? movesOf(words, props.movable, row.id, props.edge)
		: [];
	const items: MenuEntry[] = [...(row.more ?? []), ...offers, ...moves];
	const box = cn(TICK_BOX, FLOOR);
	const cell = cn(
		BODY_CELL,
		TABLE_FROZEN,
		FROZEN,
		FROZEN_END,
		tableFrozenCell({
			state: props.chosen ? "selected" : "rest",
			edge: "start",
		}),
		props.opens && (props.chosen ? FROZEN_CHOSEN_PRESS : FROZEN_PRESS),
		props.chosen ? FROZEN_CHOSEN_ACTIVE : FROZEN_ACTIVE,
	);
	return (
		<td
			data-row={row.id}
			data-column={props.place}
			data-acts=""
			tabIndex={props.here ? 0 : -1}
			className={cell}
		>
			<div className={box}>
				<span className={cn(ACTS_LINE, ROW_ACTS)}>
					{props.hasAct ? (
						<span data-act="" className={ACT_REGION}>
							{row.act ? (
								<IconActFace
									act={row.act as IconAct | IconLinkAct}
									tabIndex={-1}
								/>
							) : null}
						</span>
					) : null}
					{props.menu ? (
						<span data-more="" className={ACT_REGION}>
							{items.length ? (
								<MenuBase
									label={`${words.more} ${props.name}`}
									title={props.name}
									items={items}
									tabIndex={-1}
								/>
							) : null}
						</span>
					) : null}
				</span>
			</div>
		</td>
	);
}

const Cell = memo(function Cell(props: {
	row: TableRecord;
	column: TableColumn;
	place: number;
	leading: boolean;
	cell: TableCell | undefined;
	control: TableColumn["edit"];
	locked: boolean;
	frozen: boolean;
	shifted: boolean;
	reason: string | undefined;
	current: boolean;
	chosen: boolean;
	opens: boolean;
	here: boolean;
	editing: Editing | undefined;
	actions: GridActions;
}) {
	const { row, column, place, cell, control, actions } = props;
	const [hovered, setHovered] = useState(false);
	const starts = props.editing === "started";
	const live =
		control !== undefined && (props.editing !== undefined || hovered);
	const field: CellFit = { label: column.label, starts };
	const box = cn(
		TABLE_CELL,
		CELL,
		isEnd(column) && CELL_END,
		props.leading && props.reason !== undefined ? TALL : FLOOR,
	);
	const pinned =
		props.frozen &&
		cn(
			TABLE_FROZEN,
			FROZEN,
			props.shifted ? FROZEN_AFTER_TICK : FROZEN_AT,
			tableFrozenCell({
				state: props.chosen ? "selected" : "rest",
				edge: "end",
			}),
			props.opens && (props.chosen ? FROZEN_CHOSEN_PRESS : FROZEN_PRESS),
			props.chosen ? FROZEN_CHOSEN_ACTIVE : FROZEN_ACTIVE,
		);
	return (
		<td
			data-row={row.id}
			data-column={place}
			data-edit={control}
			tabIndex={props.here ? 0 : -1}
			onPointerEnter={control ? () => setHovered(true) : undefined}
			onPointerLeave={control ? () => setHovered(false) : undefined}
			className={cn(BODY_CELL, props.current && ROW_CURRENT_BAR, pinned)}
		>
			{live ? (
				<CellEdit
					key={starts ? "started" : "shown"}
					column={column}
					cell={cell}
					field={field}
					onEdit={(value) => actions.edit(row, column, value)}
				/>
			) : (
				<div className={box}>
					<CellValueView
						column={column}
						cell={cell}
						leading={props.leading}
						href={row.href}
						warning={row.warning}
						change={row.change}
						reason={props.reason}
					/>
					{props.locked ? <LockMark /> : null}
				</div>
			)}
		</td>
	);
});

const TICK_STOP = Symbol("tick");
const ACTS_STOP = Symbol("acts");

interface CursorCell {
	id: string | undefined;
	stop: string | symbol | undefined;
	place: Cursor;
}

function Grid(props: {
	columns: readonly TableColumn[];
	rows: readonly (TableRecord | undefined)[];
	sort: Sort | undefined;
	onSort: (column: TableColumn) => void;
	selected: string | undefined;
	current: string | undefined;
	chooser: Chooser | undefined;
	onRange: ((indices: readonly number[]) => void) | undefined;
	onOpen: ((id: string) => void) | undefined;
	onEdit: ((id: string, key: string, value: CellValue) => unknown) | undefined;
	painted: boolean;
	busy: boolean;
	more: Read<unknown> | undefined;
	label: string | undefined;
	drag: DragSource | undefined;
	movable: Movable | undefined;
	hasAct: boolean;
	menu: boolean;
}) {
	const { columns, rows, sort, painted, chooser } = props;
	useTouchHold(props.drag !== undefined || props.movable !== undefined);
	const words = useWords();
	const acting = props.hasAct || props.menu;
	const stops: readonly (string | symbol)[] = [
		...(chooser ? [TICK_STOP] : []),
		...columns.map((column) => column.key),
		...(acting ? [ACTS_STOP] : []),
	];
	const shift = stops[0] === TICK_STOP ? 1 : 0;
	const actsAt = stops.indexOf(ACTS_STOP);
	const acts = (props.hasAct ? 1 : 0) + (props.menu ? 1 : 0);
	const actsWide: VarStyle | undefined = acting
		? { "--acts": acts }
		: undefined;
	const title = use(PageTitle);
	const scroll = use(Scroller);
	const frame = useRef<HTMLDivElement>(null);
	const body = useRef<HTMLTableSectionElement>(null);
	const places = useMemo(() => {
		const map = new Map<string, number>();
		rows.forEach((each, place) => {
			if (each) map.set(each.id, place);
		});
		return map;
	}, [rows]);
	const indexOf = (id: string | undefined) => places.get(id ?? "") ?? -1;
	const [cursor, setCursor] = useState<CursorCell>();
	const cursorAt = (row: number, column: number) =>
		setCursor({
			id: rows[row]?.id,
			stop: stops[column],
			place: { row, column },
		});
	const [editing, setEditing] = useState<"started" | "entered">();
	const start = (id: string, column: number) => {
		cursorAt(indexOf(id), column);
		setEditing("started");
	};
	const found = {
		row: indexOf(cursor?.id),
		column: cursor?.stop === undefined ? -1 : stops.indexOf(cursor.stop),
	};
	const fallback = cursor?.place ?? { row: 0, column: 0 };
	const at: Cursor = {
		row:
			found.row >= 0
				? found.row
				: Math.min(fallback.row, Math.max(rows.length - 1, 0)),
		column:
			found.column >= 0
				? found.column
				: Math.min(fallback.column, Math.max(stops.length - 1, 0)),
	};
	const edits = props.onEdit !== undefined;
	const fits = useMemo(() => {
		const loaded = painted ? [] : rows.filter((row) => row !== undefined);
		if (loaded.length === 0) return [];
		return columns.map((column) =>
			Math.max(
				...loaded.map((row) => cellCharacters(column, row.cells[column.key])),
			),
		);
	}, [columns, rows, painted]);

	const cellAt = (id: string, column: number) =>
		frame.current?.querySelector<HTMLElement>(
			`td[data-row="${CSS.escape(id)}"][data-column="${column}"]`,
		);
	const [wanted, setWanted] = useState<Cursor>();
	const focusCell = (row: number, column: number) => {
		cursorAt(row, column);
		setWanted({ row, column });
	};
	const wantedId = wanted ? rows[wanted.row]?.id : undefined;
	useLayoutEffect(() => {
		if (!wanted) return;
		const cell = cellAt(rows[wanted.row]?.id ?? "", wanted.column);
		if (!cell) return;
		if (wanted.column <= shift) {
			cell.focus();
			return;
		}
		cell.focus({ preventScroll: true });
		cell.scrollIntoView({ block: "nearest", inline: "nearest" });
	}, [wanted, wantedId]);
	const open = (row: TableRecord) => {
		if (props.onOpen) props.onOpen(row.id);
		else if (row.href !== undefined) navigate(row.href);
	};
	const edit = (row: TableRecord, column: TableColumn, value: CellValue) =>
		props.onEdit?.(row.id, column.key, value);
	const run = useRef<{ from: number; to: number }>(undefined);
	const tick = (row: TableRecord, on: boolean) => {
		run.current = undefined;
		chooser?.tick(row.id, on);
	};
	const extend = (from: number, to: number) => {
		const was = run.current ?? { from, to: from };
		const now = { from: was.from, to };
		const on = rangeIds(rows, now.from, now.to);
		const off = rangeIds(rows, was.from, was.to).filter(
			(id) => !on.includes(id),
		);
		chooser?.tickSet(on, off);
		run.current = now;
	};
	const pageOf = (cell: HTMLElement) =>
		pageRows(
			scroll?.holder.current?.clientHeight ?? window.innerHeight,
			cell.closest("tr")?.getBoundingClientRect().height ?? 0,
		);

	const onFocus = (event: FocusEvent) => {
		const { target } = event;
		if (!(target instanceof HTMLElement)) return;
		const cell = target.closest<HTMLElement>("td[data-row]");
		if (!cell || !frame.current?.contains(cell)) return;
		const row = indexOf(cell.dataset.row);
		if (row < 0) return;
		const column = Number(cell.dataset.column);
		const same = row === at.row && column === at.column;
		if (!same) cursorAt(row, column);
		setEditing((now) =>
			inEdit(target) ? (same && now) || "entered" : undefined,
		);
	};
	const onBlur = (event: FocusEvent) => {
		const { target, relatedTarget } = event;
		if (!(target instanceof HTMLInputElement)) return;
		const cell = target.closest("td[data-row]");
		if (!cell) return;
		if (!(relatedTarget instanceof Node && cell.contains(relatedTarget)))
			setEditing(undefined);
	};
	const onKeyDown = (event: KeyboardEvent) => {
		const { target } = event;
		if (!(target instanceof HTMLElement)) return;
		const cell = target.closest<HTMLElement>("td[data-row]");
		if (!cell) return;
		const row = indexOf(cell.dataset.row);
		const column = Number(cell.dataset.column);
		const record = rows[row];
		const place = column - shift;
		const field = columns[place];
		const onActs = column === actsAt;
		if (!record || (!field && column >= shift && !onActs)) return;
		if (inEdit(target)) {
			if (
				(event.key === "Enter" || event.key === "Escape") &&
				target instanceof HTMLInputElement
			) {
				event.preventDefault();
				setEditing(undefined);
				cell.focus();
			}
			return;
		}
		const step = props.movable ? stepKey(event) : undefined;
		if (step && props.movable) {
			event.preventDefault();
			const moved = stepOf(props.movable.ids(), record.id, step);
			if (moved) {
				props.movable.move(record.id, moved);
				setWanted({ row: moved.index, column });
			}
			return;
		}
		if (
			event.key === "ContextMenu" ||
			(event.shiftKey && event.key === "F10")
		) {
			event.preventDefault();
			pressIn(cell, "[data-more] button");
			return;
		}
		const to = moveCursor(event.key, { row, column }, event.ctrlKey, {
			rows: rows.length,
			columns: stops.length,
			page: pageOf(cell),
		});
		if (target !== cell && !to) return;
		if (to) {
			event.preventDefault();
			if (chooser && event.shiftKey && alongRows(event.key)) {
				extend(row, to.row);
			} else {
				run.current = undefined;
			}
			focusCell(to.row, to.column);
			return;
		}
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		const enter = event.key === "Enter";
		const space = event.key === " ";
		const x = event.key.toLowerCase() === "x";
		if (onActs) {
			if (!enter && !space) return;
			event.preventDefault();
			pressIn(
				cell,
				record.act ? "[data-act] :is(button, a)" : "[data-more] button",
			);
			return;
		}
		if (
			enter &&
			record.act &&
			(event.shiftKey ||
				(field && props.onOpen === undefined && record.href === undefined))
		) {
			event.preventDefault();
			pressIn(cell, "[data-act] :is(button, a)");
			return;
		}
		const toggle = () => {
			if (record.blocked === undefined) {
				tick(record, !chooser?.ticked(record.id));
			}
		};
		if (!field) {
			if (!enter && !space && !x) return;
			event.preventDefault();
			toggle();
			return;
		}
		const edit = editOf(columns, place, edits, record);
		if (edit && (enter || space)) {
			event.preventDefault();
			start(record.id, column);
			return;
		}
		if (chooser && (x || space)) {
			event.preventDefault();
			toggle();
			return;
		}
		if (!enter) return;
		event.preventDefault();
		const link = place === 0 ? cell.querySelector("a") : null;
		if (link) link.click();
		else open(record);
	};
	const pressIn = (cell: HTMLElement, control: string) =>
		cell.closest("tr")?.querySelector<HTMLElement>(control)?.click();
	const dragged = (id: string): Dragged => ({
		kind: props.drag?.kind ?? "",
		picked: chooser?.ticked(id) ? chooser.pick : { ids: [id] },
	});
	const onPointerDown = (event: PointerEvent) => {
		if (!props.drag && !props.movable) return;
		const { target } = event;
		if (!(target instanceof Element)) return;
		const cell = target.closest<HTMLElement>("td[data-row]");
		if (!cell || !frame.current?.contains(cell)) return;
		if (cell.hasAttribute("data-choose") || cell.hasAttribute("data-acts"))
			return;
		const id = cell.dataset.row ?? "";
		press(event, () => {
			const record = rows.find((one) => one?.id === id);
			if (!record) return undefined;
			const ticked =
				chooser?.ticked(id) === true && record.blocked === undefined;
			const lead = columns[0];
			const name = lead ? shown(lead, record.cells[lead.key]) : id;
			const count = ticked ? (chooser?.count ?? 1) : 1;
			return {
				drag: props.drag && dragged(id),
				label: draggedLabel(words, name, count),
				reorder:
					props.movable && count <= 1 ? { id, ...props.movable } : undefined,
			};
		});
	};
	const onClick = (event: MouseEvent, row: TableRecord) => {
		run.current = undefined;
		const { target } = event;
		if (!(target instanceof HTMLElement)) return;
		if (!event.currentTarget.contains(target)) return;
		const editable = target.closest<HTMLElement>("td[data-edit]");
		if (editable) {
			const column = Number(editable.dataset.column);
			const live =
				editing !== undefined &&
				at.row === indexOf(row.id) &&
				at.column === column;
			if (!live) start(row.id, column);
			return;
		}
		if (target.closest("td[data-choose], td[data-acts], a")) return;
		if (props.onOpen || row.href !== undefined) open(row);
	};

	const opens = props.onOpen !== undefined;
	const latest = useRef({ start, edit, click: onClick, tick, dragged });
	latest.current = { start, edit, click: onClick, tick, dragged };
	const [actions] = useState<GridActions>(() => ({
		dragged: (id) => latest.current.dragged(id),
		start: (row, column) => latest.current.start(row, column),
		edit: (row, column, value) => latest.current.edit(row, column, value),
		click: (event, row) => latest.current.click(event, row),
		tick: (row, on) => latest.current.tick(row, on),
	}));
	const reach = tickable(rows.filter((one) => one !== undefined)).length > 0;

	const keyAt = (index: number) =>
		painted ? index : (rows[index]?.id ?? `~${index}`);
	const rowAt = (index: number) => {
		const row = rows[index];
		return painted || !row ? (
			<PaintedRow
				key={keyAt(index)}
				index={index}
				columns={columns}
				choosing={chooser !== undefined}
				acts={acting}
			/>
		) : (
			<Row
				key={row.id}
				row={row}
				index={index}
				columns={columns}
				chosen={row.id === props.selected}
				current={row.id === props.current}
				choosing={chooser !== undefined}
				ticked={chooser?.ticked(row.id) ?? false}
				opens={opens || row.href !== undefined}
				edits={edits}
				cursor={index === at.row ? at.column : -1}
				editing={index === at.row ? editing : undefined}
				hasAct={props.hasAct}
				menu={props.menu}
				kind={props.drag?.kind}
				movable={props.movable}
				edge={props.movable ? edgeOf(index, rows.length) : undefined}
				actions={actions}
			/>
		);
	};

	return (
		<div className={FORM}>
			<div
				ref={frame}
				className={cn(
					CARD,
					BOX,
					chooser ? SCROLLS_TICKED : SCROLLS,
					acting && SCROLLS_END,
				)}
				style={actsWide}
			>
				<table
					// biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: a table whose keyboard is a cell cursor is the WAI-ARIA grid
					role="grid"
					aria-label={props.label}
					aria-labelledby={props.label ? undefined : title}
					aria-busy={props.busy || undefined}
					aria-rowcount={rows.length + 1}
					onFocus={onFocus}
					onBlur={onBlur}
					onKeyDown={onKeyDown}
					onPointerDown={onPointerDown}
					onDragStart={
						props.drag || props.movable
							? (event) => event.preventDefault()
							: undefined
					}
					style={{
						minWidth: gridFloor(
							columns,
							chooser !== undefined,
							acts,
							ageWidest(),
							fits,
						),
					}}
					className={cn(TABLE, GRID)}
				>
					<Cols
						columns={columns}
						choosing={chooser !== undefined}
						acts={acts}
						fits={fits}
					/>
					<thead>
						<tr aria-rowindex={1} className={tableRow({ state: "rest" })}>
							{chooser ? (
								<th
									scope="col"
									className={cn(HEAD_CELL, cn(TABLE_FROZEN, FROZEN, FROZEN_AT))}
								>
									<div
										className={cn(
											TICK_BOX,
											HEAD_FLOOR,
											tableFrozenCell({ state: "rest" }),
										)}
									>
										<Field.Root disabled={!reach}>
											<HeldCheckbox
												checked={chooser.head}
												onChange={() => chooser.toggleAll()}
												label={words.chooseAll}
											/>
										</Field.Root>
									</div>
								</th>
							) : null}
							{columns.map((column, place) => (
								<HeadCell
									key={column.key}
									column={column}
									sort={sort}
									frozen={place === 0}
									shifted={chooser !== undefined}
									onSort={() => props.onSort(column)}
								/>
							))}
							{acting ? (
								<th
									scope="col"
									className={cn(
										HEAD_CELL,
										cn(TABLE_FROZEN, FROZEN, FROZEN_END),
									)}
								>
									<div
										className={cn(
											HEAD_FLOOR,
											tableFrozenCell({ state: "rest", edge: "start" }),
										)}
									>
										<span className="sr-only">{words.actions}</span>
									</div>
								</th>
							) : null}
						</tr>
					</thead>
					<tbody ref={body} className={BODY_ROWS}>
						<Window
							box={body}
							keep={at.row}
							spacer="tr"
							count={rows.length}
							keyOf={keyAt}
							row={rowAt}
							onRange={props.onRange}
						/>
					</tbody>
				</table>
			</div>
			{props.more ? (
				<MoreRow
					read={props.more}
					empty={rows.length === 0}
					paint={() => (
						<MorePage
							columns={columns}
							choosing={chooser !== undefined}
							acts={acts}
							fits={fits}
						/>
					)}
				/>
			) : null}
		</div>
	);
}

function Cols(props: {
	columns: readonly TableColumn[];
	choosing: boolean;
	acts: number;
	fits: readonly (number | undefined)[];
}) {
	return (
		<colgroup>
			{props.choosing ? <col className={TICK_WIDTH} /> : null}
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

function MorePage(props: {
	columns: readonly TableColumn[];
	choosing: boolean;
	acts: number;
	fits: readonly (number | undefined)[];
}) {
	return (
		<div
			aria-hidden
			className={cn(CARD, BOX, props.choosing ? SCROLLS_TICKED : SCROLLS)}
		>
			<table
				style={{
					minWidth: gridFloor(
						props.columns,
						props.choosing,
						props.acts,
						ageWidest(),
						props.fits,
					),
				}}
				className={cn(TABLE, GRID)}
			>
				<Cols
					columns={props.columns}
					choosing={props.choosing}
					acts={props.acts}
					fits={props.fits}
				/>
				<tbody className={BODY_ROWS}>
					{Array.from({ length: PAINT_ROWS }, (_, index) => (
						<PaintedRow
							key={index}
							index={index}
							columns={props.columns}
							choosing={props.choosing}
							acts={props.acts > 0}
						/>
					))}
				</tbody>
			</table>
		</div>
	);
}

function HeadCell(props: {
	column: TableColumn;
	sort: Sort | undefined;
	frozen: boolean;
	shifted: boolean;
	onSort: () => void;
}) {
	const { column, sort, frozen } = props;
	const end = isEnd(column);
	const direction = sort?.key === column.key ? sort.direction : undefined;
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
	const lock = column.locked ? <LockMark /> : null;
	const content = (
		<>
			{end ? glyph : null}
			{label}
			{lock}
			{end ? null : glyph}
		</>
	);
	const edge = frozen && tableFrozenCell({ state: "rest", edge: "end" });
	return (
		<th
			scope="col"
			aria-sort={column.sortable ? (direction ?? "none") : undefined}
			className={cn(
				HEAD_CELL,
				end ? END : START,
				frozen &&
					cn(
						TABLE_FROZEN,
						FROZEN,
						props.shifted ? FROZEN_AFTER_TICK : FROZEN_AT,
					),
			)}
		>
			{column.sortable ? (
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
					{content}
				</button>
			) : (
				<div
					className={cn(TABLE_CELL, HEAD_FLOOR, edge, HEAD, end && CELL_END)}
				>
					{label}
					{lock}
				</div>
			)}
		</th>
	);
}

function Age(props: { moment: string }) {
	return useClock((now) => age(props.moment, now));
}

function CellValueView(props: {
	column: TableColumn;
	cell: TableCell | undefined;
	leading: boolean;
	href: string | undefined;
	warning: string | undefined;
	change: ChangeKind | undefined;
	reason: string | undefined;
}) {
	const { column, cell, leading } = props;
	if (cell === null || cell === undefined) return null;
	if (leading) {
		const strong = cn(
			text({ role: "body" }),
			textStrong({ role: "body" }),
			VALUE,
		);
		const name =
			props.href !== undefined ? (
				<a href={props.href} onClick={follow} tabIndex={-1} className={strong}>
					{shown(column, cell)}
				</a>
			) : (
				<span className={strong}>{shown(column, cell)}</span>
			);
		const line =
			props.warning === undefined ? (
				name
			) : (
				<span className={cn(TABLE_NAME, CHANGE)}>
					{name}
					<WarningMark label={props.warning} />
				</span>
			);
		const stack =
			props.reason === undefined ? (
				line
			) : (
				<span className={REASON_STACK}>
					{line}
					<span className={cn(text({ role: "meta" }), VALUE)}>
						{props.reason}
					</span>
				</span>
			);
		if (props.change === undefined) return stack;
		return (
			<span className={cn(TABLE_NAME, CHANGE_LEAD)}>
				<span className={MARK_LINE}>
					<ChangeMark kind={props.change} />
				</span>
				{stack}
			</span>
		);
	}
	switch (column.kind) {
		case "status": {
			const status = cell as StatusMark;
			return <StatusBase tone={status.tone} label={status.label} />;
		}
		case "change": {
			if (!isChangeCell(cell)) return null;
			const kind = changeKind(cell);
			if (kind === undefined) return null;
			return (
				<span className={cn(CHANGE, TABLE_CHANGE)}>
					{cell.before !== null && (
						<span
							className={cn(
								tableChangeValue({
									kind: kind === "removed" ? "removed" : "before",
								}),
								column.wrap ? CHANGE_WRAP : VALUE,
							)}
						>
							{cell.before}
						</span>
					)}
					{kind === "changed" && <Icon name="ArrowRight" fit="meta" />}
					{cell.after !== null && (
						<span
							className={cn(
								tableChangeValue({
									kind: kind === "added" ? "added" : "after",
								}),
								column.wrap ? CHANGE_WRAP : VALUE,
							)}
						>
							{cell.after}
						</span>
					)}
				</span>
			);
		}
		case "chip": {
			const chip = chipOf(column, cell);
			return chip ? <ChipBase family={chip.family} label={chip.label} /> : null;
		}
		case "source":
			return (
				<span
					className={cn(text({ role: "code" }), column.wrap ? WRAP : VALUE)}
				>
					{shown(column, cell)}
				</span>
			);
		case "number":
			return (
				<span className={cn(text({ role: "body" }), VALUE)}>
					{shown(column, cell)}
				</span>
			);
		case "age":
			return (
				<span className={cn(text({ role: "meta" }), VALUE)}>
					<Age moment={String(cell)} />
				</span>
			);
		default:
			return (
				<span
					className={cn(text({ role: "body" }), column.wrap ? WRAP : VALUE)}
				>
					{shown(column, cell)}
				</span>
			);
	}
}

function CellEdit(props: {
	column: TableColumn;
	cell: TableCell | undefined;
	field: CellFit;
	onEdit: (value: CellValue) => unknown;
}) {
	const { column, cell } = props;
	const [draft, setDraft] = useState(
		cell === null || cell === undefined ? "" : String(cell),
	);
	const number = column.kind === "number";
	return (
		<HeldInput
			cell={props.field}
			kind={number ? "number" : column.kind === "source" ? "source" : "text"}
			value={draft}
			onChange={setDraft}
			onCommit={(value) =>
				props.onEdit(
					number ? (value.trim() === "" ? null : Number(value)) : value,
				)
			}
		/>
	);
}

function PaintedCell(props: {
	column: TableColumn;
	leading: boolean;
	index: number;
}) {
	const { column, index } = props;
	if (props.leading)
		return (
			<span
				className={cn(
					text({ role: "body" }),
					textStrong({ role: "body" }),
					VALUE,
				)}
			>
				<Painted role="name" at={index} />
			</span>
		);
	switch (column.kind) {
		case "status":
			return <StatusBase painted />;
		case "chip":
			return <ChipBase family={column.family} label="" painted />;
		case "source":
			return (
				<span className={cn(text({ role: "code" }), VALUE)}>
					<Painted role="id" at={index} />
				</span>
			);
		case "number":
		case "age":
			return (
				<span
					className={cn(
						text({ role: column.kind === "age" ? "meta" : "body" }),
						VALUE,
					)}
				>
					<Painted role="figure" at={index} />
				</span>
			);
		default:
			return (
				<span className={cn(text({ role: "body" }), VALUE)}>
					<Painted role="phrase" at={index + 1} />
				</span>
			);
	}
}

function PaintedRow(props: {
	index: number;
	columns: readonly TableColumn[];
	choosing: boolean;
	acts: boolean;
}) {
	return (
		<tr inert className={tableRow({ state: "rest" })}>
			{props.choosing ? (
				<td className={cn(BODY_CELL, cn(TABLE_FROZEN, FROZEN, FROZEN_AT))}>
					<div
						className={cn(TICK_BOX, FLOOR, tableFrozenCell({ state: "rest" }))}
					>
						<HeldCheckbox checked={false} onChange={NOOP} label="" painted />
					</div>
				</td>
			) : null}
			{props.columns.map((column, place) => {
				const frozen = place === 0;
				return (
					<td
						key={column.key}
						className={cn(
							BODY_CELL,
							frozen &&
								cn(
									TABLE_FROZEN,
									FROZEN,
									props.choosing ? FROZEN_AFTER_TICK : FROZEN_AT,
								),
						)}
					>
						<div
							className={cn(
								TABLE_CELL,
								FLOOR,
								CELL,
								isEnd(column) && CELL_END,
								frozen && tableFrozenCell({ state: "rest", edge: "end" }),
							)}
						>
							<PaintedCell
								column={column}
								leading={place === 0}
								index={props.index + place}
							/>
						</div>
					</td>
				);
			})}
			{props.acts ? (
				<td className={cn(BODY_CELL, TABLE_FROZEN, FROZEN, FROZEN_END)}>
					<div
						className={cn(
							TICK_BOX,
							FLOOR,
							tableFrozenCell({ state: "rest", edge: "start" }),
						)}
					/>
				</td>
			) : null}
		</tr>
	);
}

function Phone(props: {
	columns: readonly TableColumn[];
	rows: readonly TableRecord[];
	sort: Sort | undefined;
	onSort: (sort: Sort) => void;
	selected: string | undefined;
	current: string | undefined;
	onOpen: ((id: string) => void) | undefined;
	chooser: Chooser | undefined;
	painted: boolean;
	more: Read<unknown> | undefined;
	blank: TableRecord | undefined;
	drag: DragSource | undefined;
	movable: Movable | undefined;
	warns: boolean;
	links: boolean;
	changes: boolean;
}) {
	const words = useWords();
	const { columns, sort, chooser } = props;
	const box = useRef<HTMLDivElement>(null);
	const [leading, ...rest] = columns;
	const statuses = rest.filter((column) => column.kind === "status");
	const chip = rest.find((column) => column.kind === "chip");
	const ageColumn = rest.find((column) => column.kind === "age");
	const meta = rest.filter(
		(column) =>
			column.kind !== "status" && column !== chip && column !== ageColumn,
	);
	const sentence = (column: TableColumn) =>
		column.kind === "change" || column.wrap === true;
	const lined = meta.some(sentence);
	const stated = meta.filter((column) => column.wrap !== true);
	const named = touchNamed(stated);
	const sortable = columns.filter((column) => column.sortable);
	const sortedBy = sortable.find((column) => column.key === sort?.key);
	const arrow = sort?.direction === "ascending" ? "ArrowUp" : "ArrowDown";
	const pick = sortable.length ? (
		<div className={BAR}>
			<HeldPicker<string>
				label={words.sort}
				options={sortable.map((column) => ({
					value: column.key,
					label: column.label,
					leading: column === sortedBy ? { icon: arrow } : undefined,
				}))}
				value={sortedBy?.key}
				onChange={(key) => {
					const column = sortable.find((each) => each.key === key);
					if (!column) return;
					props.onSort(
						sort?.key === key
							? { key, direction: turnedOver(sort.direction) }
							: { key, direction: firstDirection(column) },
					);
				}}
				fit="row"
			/>
		</div>
	) : null;
	const cell = (record: TableRecord, column: TableColumn | undefined) =>
		column ? record.cells[column.key] : undefined;
	const { onOpen, painted } = props;
	const rowOf = (record: TableRecord, painted: boolean): RowItem => {
		const region = <R,>(fn: (one: TableRecord) => R): R =>
			painted ? (painting(fn, record) as R) : fn(record);
		const facts: Fact[] = [];
		for (const status of statuses) {
			const state = region((one) => {
				if (painted) return { tone: "done" as const, label: "" };
				const cellOf = cell(one, status);
				if (!isStatusFact(cellOf)) return undefined;
				const word = cellOf.label ?? words[cellOf.tone];
				return {
					tone: cellOf.tone,
					label: statuses.length > 1 ? `${status.label}: ${word}` : word,
				};
			});
			if (state) facts.push(state);
		}
		if (props.warns && record.warning !== undefined)
			facts.push({ warning: record.warning });
		if (chip?.kind === "chip") {
			const kind = region((one) => {
				if (painted) return { family: chip.family, label: "" };
				return chipOf(chip, cell(one, chip));
			});
			if (kind) facts.push(kind);
		}
		const long: string[] = [];
		if (stated.length || chooser) {
			const split = region((one) => {
				const parts = stated
					.filter((column) => !isChangeCell(cell(one, column)))
					.map((column) => {
						const at = cell(one, column);
						if (column.kind === "number" && at !== null && at !== undefined)
							return `${column.label} ${at}`;
						const word = isStatusFact(at)
							? (at.label ?? words[at.tone])
							: shown(column, at);
						return named.has(column.key) && word !== ""
							? `${column.label}: ${word}`
							: word;
					})
					.filter((part) => part !== "");
				const moved = one.blocked === undefined ? chooseReason(one) : undefined;
				const split = touchFacts(parts, moved);
				return split.facts.length || split.said.length ? split : undefined;
			});
			if (isTouchSplit(split)) {
				facts.push(...split.facts);
				long.push(...split.said);
			} else if (split !== undefined) facts.push("");
		}
		const said = lined
			? painted
				? ""
				: [
						...long,
						...meta
							.filter(sentence)
							.map((column) => {
								const at = cell(record, column);
								if (isChangeCell(at)) return changeMeta(at, words);
								return shown(column, at);
							})
							.filter((part) => part !== ""),
					].join("; ")
			: !painted && long.length > 0
				? long.join("; ")
				: undefined;
		return {
			key: record.id,
			title: region((one) =>
				leading ? shown(leading, cell(one, leading)) : one.id,
			),
			leading: chooser
				? {
						check: {
							checked: chooser.ticked(record.id),
							onChange: (on) => chooser.tick(record.id, on),
							blocked: record.blocked,
						},
					}
				: undefined,
			facts: facts.length ? facts : undefined,
			line: said === "" && !painted ? undefined : said,
			trailing: ageColumn
				? region((one) => {
						if (painted) return { age: "" };
						const when = cell(one, ageColumn);
						return typeof when === "string" ? { age: when } : undefined;
					})
				: undefined,
			change: props.changes ? record.change : undefined,
			href: props.links ? record.href : undefined,
			act: painted
				? undefined
				: (record.act as IconAct | IconLinkAct | undefined),
			more: painted ? undefined : record.more,
			drag: painted
				? undefined
				: props.drag && {
						kind: props.drag.kind,
						picked: chooser?.ticked(record.id)
							? chooser.pick
							: { ids: [record.id] },
					},
			drop: painted ? undefined : record.drop,
			selected:
				record.id === props.selected ||
				record.id === props.current ||
				undefined,
			onOpen: onOpen ? () => onOpen(record.id) : undefined,
		};
	};
	return (
		<>
			{pick}
			<SheetCard box={box}>
				<Rows
					drawn={
						painted
							? { painted: true, phase: "waiting", value: placeholderData() }
							: {
									painted: false,
									value: props.rows.map((one) => rowOf(one, false)),
								}
					}
					box={box}
					movable={props.movable}
					paint={
						painted && props.rows[0] ? rowOf(props.rows[0], true) : undefined
					}
				/>
				{props.more && props.blank ? (
					<MoreRow
						read={props.more}
						empty={props.rows.length === 0}
						inset
						paint={() => (
							<Rows
								drawn={{
									painted: true,
									phase: "waiting",
									value: placeholderData(),
								}}
								tail
								paint={props.blank ? rowOf(props.blank, true) : undefined}
							/>
						)}
					/>
				) : null}
			</SheetCard>
		</>
	);
}
