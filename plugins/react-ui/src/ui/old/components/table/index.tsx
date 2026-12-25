import { cn } from "@slotform/ui-core/cn";
import type {
	Dragged,
	DragSource,
	Reorder,
	TableChoice,
	TableColumn,
	TablePick,
	TableRowRegions,
} from "@slotform/ui-core/descriptors";
import { formatterFor } from "@slotform/ui-core/format";
import {
	type Chooser,
	hideable,
	idsChooser,
	isPick,
	nextSort,
	pickChooser,
	type Sort,
	sorted,
	tableRecord,
} from "@slotform/ui-core/list-state";
import { PAINT_ROWS } from "@slotform/ui-core/paint";
import { usePort } from "@slotform/ui-core/react/port";
import { useCollection, useWindow } from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import {
	type Datum,
	isQuery,
	pagesOf,
	type Query,
	readKey,
	sameQuery,
	windowOf,
} from "@slotform/ui-core/read";
import { text } from "@slotform/ui-core/roster/shared";
import {
	numberedPage,
	pagerPages,
	pagesCovering,
} from "@slotform/ui-core/window";
import {
	use,
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { useOneAct } from "../../../lib/act.ts";
import type { Closed } from "../../../lib/closed.ts";
import { useColumns } from "../../../lib/columns.ts";
import { useDropActs } from "../../../lib/drag.ts";
import type { Empty } from "../../../lib/empty.tsx";
import { useFits } from "../../../lib/fit.ts";
import { follow, useRoute } from "../../../lib/navigate.ts";
import {
	FrameBody,
	FrameLine,
	StateLine,
	stillOf,
} from "../../../lib/read.tsx";
import { useMovable } from "../../../lib/reorder.ts";
import { useReadingKept } from "../../../lib/subject.ts";
import { Scroller } from "../../../lib/window.tsx";
import { BAR, type Entry, FORM } from "./cell.tsx";
import { ColumnsMenu } from "./columns.tsx";
import { Grid } from "./grid.tsx";
import { Phone } from "./phone.tsx";

const COUNT = "me-auto tabular-nums";
const TOTAL = formatterFor("number");

interface TableBase<T, Q> extends Closed {
	/** The items the rows draw: constants, a selection (painted until its read lands), or a window read (`api.x.list.query(input)` of a windowed query) that sizes the grid to its total and loads the pages in view. */
	items: Datum<readonly T[]> | Query<readonly T[], Q>;
	/** How a window read is walked: scrolled through (the default), or `"pages"`, numbered pages whose number and size are the URL's `page` and `size` (the size defaulting to the read's page), so a page is a link to share. */
	navigation?: "scroll" | "pages";
	/** The columns in order, the first the row's name, each reading its cell from the item. */
	columns: readonly TableColumn<T>[];
	/** The row's own regions, each read from the item: its id, link, warning, change mark, act, more menu and drop. */
	row: RowRegions<T, Q>;
	/** The rows drag onto a `drop`, carrying `{ kind, picked }`; each drop that takes the kind is also an entry in the rows' more menu. */
	drag?: DragSource;
	/** What the table says in its own box when its `items` selection answers none: a `sentence` and an optional act. */
	empty?: Empty;
	/** The rows move within the grid while it is unsorted, by pointer, Alt with the arrows, or the more menu; `onMove` hears each move. */
	reorder?: Reorder;
	/** The table's accessible name, for a page that holds more than one table; it also names the viewer's column choice. */
	label?: string;
	/** The open record's id, washed as selected. */
	selected?: string;
	/** The id of the current row apart from the open record (what is playing, the step a run is at), drawn with the current bar. */
	current?: string;
	/** Opens a record: a press on its row, or Enter on any of its cells. */
	onOpen?: (id: string) => void;
}

type Chooses<T, Q> =
	| { choose?: undefined }
	| {
			/** The rows the viewer ticks: `{ chosen, onChange }`, or `{ picked, onPick }` over a paginated read, with `blocked` and `moved` reasons under a row's name. */
			choose: TableChoice<T> | TablePick<T, Q>;
	  };

/** The Table's row regions: ui-core's, with the platform's `act` and `more`, which may open a `sheet` and whose `label` or `blocked` may be a selection. */
export type RowRegions<T, Q = unknown> = TableRowRegions<
	T,
	Q,
	NonNullable<Entry["act"]>,
	NonNullable<Entry["more"]>
>;

/** Records in columns, from items. */
export type TableProps<T = unknown, Q = unknown> = TableBase<T, Q> &
	Chooses<T, Q>;

const OFFER = (): Dragged => ({ kind: "", picked: { ids: [] } });

const recordId = (record: Entry | undefined) => record?.id;

const PAINTED: readonly undefined[] = Array.from({ length: PAINT_ROWS });

/** Where its own width reaches the split floor a grid of sortable heads over one row per record, its leading column frozen, its keyboard a cell cursor; narrower, one list row per record under the sort's pick. The sort, selection, current record and the record the viewer reads carry across. */
export function Table<T, Q = unknown>(props: TableProps<T, Q>) {
	const { choose } = props;
	const words = useWords();
	const rootBox = useRef<HTMLDivElement | null>(null);
	const [wide, fit] = useFits();
	const root = useCallback(
		(node: HTMLDivElement | null) => {
			rootBox.current = node;
			fit(node);
		},
		[fit],
	);
	const scroll = use(Scroller);
	useReadingKept(rootBox, scroll?.node ?? null, wide);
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
	const sorting = isQuery(props.items) ? props.items.sorting : undefined;
	const items$ = useMemo<Datum<readonly T[]>>(
		() =>
			sorting && sort
				? sorting.by({
						column: sort.key,
						direction: sort.direction === "ascending" ? "asc" : "desc",
					})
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
	const { drawn, frame } = useCollection(items$);
	const view = useWindow(windowRead);
	const route = useRoute();
	const numbered =
		props.navigation === "pages" && windowRead !== undefined && view
			? numberedOf(route, view.size, view.total)
			: undefined;
	const virtual =
		numbered === undefined &&
		windowRead !== undefined &&
		scroll !== null &&
		wide;
	const record = (item: T): Entry =>
		tableRecord(item, columns, props.row, props.choose);
	let made: readonly (Entry | undefined)[] | undefined;
	if (numbered && view) {
		const rows = numbered.indices.map((at) => view.rows[at] as T | undefined);
		made = rows.every((row) => row !== undefined)
			? rows.map((row) => record(row as T))
			: undefined;
	} else if (virtual && view) {
		const placed = new Array<Entry | undefined>(view.total);
		(view.rows as readonly T[]).forEach((item, at) => {
			placed[at] = record(item);
		});
		made = placed;
	} else if (!virtual && !drawn.painted) {
		const all = drawn.value.map(record);
		made = sorting ? all : sorted(all, columns, sort);
	}
	const painted = made === undefined;
	const { rows: records, movable } = useMovable({
		reorder: props.reorder,
		on: !painted && sort === undefined,
		source: virtual ? view?.rows : drawn.painted ? undefined : drawn.value,
		rows: made ?? PAINTED,
		idOf: recordId,
		box: rootBox,
	});
	const standing = records.filter((one): one is Entry => one !== undefined);
	const more = painted ? undefined : pagesOf(items$);
	const query = more?.query as Q | undefined;
	const total = view && windowRead ? view.total : undefined;
	const pick = choose && isPick(choose) ? choose : undefined;
	const counts = query === undefined ? undefined : pick?.all;
	const port = usePort();
	const wanted = useRef({ query, pick });
	useLayoutEffect(() => {
		wanted.current = { query, pick };
	});
	const everyRow = useOneAct(
		"toast",
		counts === undefined || query === undefined
			? undefined
			: {
					label: words.chooseAll,
					subject: query,
					onAct: async () => {
						const { count, snapshot } = await port.ask(counts(query));
						const now = wanted.current;
						if (sameQuery(now.query, query))
							now.pick?.onPick({ query, except: [], snapshot, count });
					},
				},
	);
	const revisions = pick?.revision;
	let chooser: Chooser | undefined;
	if (pick)
		chooser = pickChooser(standing, pick.picked, pick.onPick, {
			all: counts && (() => void everyRow.press(true)),
			revisionOf:
				revisions &&
				((id) => {
					const loaded = (
						view ? view.rows : drawn.painted ? [] : drawn.value
					) as readonly (T | undefined)[];
					const item = loaded.find(
						(one) => one !== undefined && props.row.id(one) === id,
					);
					return item === undefined ? undefined : revisions(item);
				}),
		});
	else if (choose && !isPick(choose))
		chooser = idsChooser(standing, choose.chosen, choose.onChange);
	const key = readKey(items$);
	const last = useRef(key);
	useEffect(() => {
		if (!pick || !("query" in pick.picked)) return;
		if (!sameQuery(pick.picked.query, query)) pick.onPick({ ids: [] });
	});
	useLayoutEffect(() => {
		if (last.current === key) return;
		last.current = key;
		scroll?.holder.current?.scrollTo({ top: 0 });
	}, [key, scroll]);
	const [missed, setMissed] = useState<readonly number[]>();
	const onRange = useCallback(
		(indices: readonly number[], again = false) => {
			if (!view) return;
			view.ensure(pagesCovering(indices, view.size, view.total), again).then(
				() => setMissed(undefined),
				() => setMissed(indices),
			);
		},
		[view],
	);
	const shown = numbered?.indices.join();
	useEffect(() => {
		if (shown) onRange(shown.split(",").map(Number));
	}, [shown, onRange]);
	const offered = useDropActs(props.drag?.kind, OFFER).length > 0;
	const menu = props.row.more !== undefined || movable !== undefined || offered;
	const count =
		total === undefined ? null : (
			<span className={cn(text({ role: "meta" }), COUNT)}>
				{TOTAL.format(total)}
			</span>
		);
	const columnsMenu = hideable(props.columns) ? (
		<ColumnsMenu
			columns={props.columns}
			choice={choice}
			onToggle={toggle}
			onReset={reset}
		/>
	) : null;
	const bar =
		wide && (columnsMenu || count) ? (
			<div className={BAR}>
				{count}
				{columnsMenu}
			</div>
		) : null;
	const gridMore = virtual || numbered ? undefined : more;
	const gridRange = virtual ? onRange : undefined;
	const form = wide ? (
		<Grid
			columns={columns}
			rows={records}
			sort={sort}
			onSort={(column) => setSort((now) => nextSort(now, column))}
			selected={props.selected}
			chooser={chooser}
			current={props.current}
			onOpen={props.onOpen}
			painted={painted}
			busy={frame.holds && frame.shape === "waiting"}
			more={gridMore}
			onRange={gridRange}
			label={props.label}
			drag={props.drag}
			movable={movable}
			hasAct={props.row.act !== undefined}
			menu={menu}
		/>
	) : (
		<Phone
			columns={columns}
			rows={standing}
			sort={sort}
			onSort={setSort}
			selected={props.selected}
			current={props.current}
			onOpen={props.onOpen}
			chooser={chooser}
			painted={painted}
			more={numbered ? undefined : more}
			drag={props.drag}
			movable={movable}
			label={props.label}
		/>
	);
	const failed = missed ? (
		<StateLine
			sentence={words.moreFailed}
			act={{ label: words.retry, onAct: () => onRange(missed, true) }}
		/>
	) : null;
	return (
		<div ref={root} data-wide="" data-still={stillOf(frame)} className={FORM}>
			<FrameBody frame={frame} empty={props.empty}>
				<FrameLine frame={frame} />
				{bar}
				{form}
				{failed}
				{numbered && numbered.pages > 1 ? (
					<Pager route={route} {...numbered} />
				) : null}
			</FrameBody>
		</div>
	);
}

function numberedOf(route: string, fallback: number, total: number) {
	const search = new URL(route, "http://route").searchParams;
	const size = Number(search.get("size")) || fallback;
	return { ...numberedPage(Number(search.get("page")), size, total), size };
}

function pageHref(route: string, page: number, size: number): string {
	const url = new URL(route, "http://route");
	url.searchParams.set("page", String(page));
	url.searchParams.set("size", String(size));
	return url.pathname + url.search + url.hash;
}

const PAGER = "flex flex-wrap items-center gap-1 pt-3";
const PAGE =
	"min-w-8 rounded-sm px-2 py-1 text-center text-ink-meta hover:bg-wash-hover active:bg-wash-press focus-visible:outline-2 aria-[current=page]:bg-wash-selected aria-[current=page]:text-ink-body";

function Pager(props: {
	route: string;
	page: number;
	pages: number;
	size: number;
}) {
	const words = useWords();
	const { route, page, pages, size } = props;
	const link = (to: number, label: string, content: string) => (
		<a
			key={label}
			href={pageHref(route, to, size)}
			onClick={follow}
			aria-label={label}
			aria-current={to === page ? "page" : undefined}
			className={cn(text({ role: "meta" }), PAGE)}
		>
			{content}
		</a>
	);
	return (
		<nav aria-label={words.pager} className={PAGER}>
			{page > 1 ? link(page - 1, words.previousPage, "‹") : null}
			{pagerPages(page, pages).map((at, index) =>
				at === null ? (
					<span key={`gap${index}`} className={text({ role: "meta" })}>
						…
					</span>
				) : (
					link(at, String(at), String(at))
				),
			)}
			{page < pages ? link(page + 1, words.nextPage, "›") : null}
		</nav>
	);
}
