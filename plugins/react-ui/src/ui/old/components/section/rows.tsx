import { cn } from "@slotform/ui-core/cn";
import {
	folding,
	isCopy,
	isStatusFact,
	isWarningFact,
	type SheetEntry,
	sheetEntries,
	toggled,
	treeMove,
	treeRows,
	treeStop,
} from "@slotform/ui-core/list-state";
import { PAINT_ROWS } from "@slotform/ui-core/paint";
import { useArrivals } from "@slotform/ui-core/react/arrive";
import { useReach } from "@slotform/ui-core/react/read";
import { type Drawn, isSelection, type Query } from "@slotform/ui-core/read";
import { isRun, partText } from "@slotform/ui-core/runs";
import { VIRTUAL_FROM } from "@slotform/ui-core/window";
import {
	type ComponentProps,
	type FocusEvent,
	type KeyboardEvent,
	type ReactElement,
	type ReactNode,
	type RefObject,
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { MoreRow } from "../../../lib/more.tsx";
import { ListedRoute, useRoute } from "../../../lib/navigate.ts";
import { edgeOf, type Movable } from "../../../lib/reorder.ts";
import { Window } from "../../../lib/window.tsx";
import { TREE_DIVIDER } from "../../atoms/section/card.tsx";
import { FileRowItem } from "../file-row/index.tsx";
import { RowItem } from "../row/index.tsx";
import { BandHead } from "./band.tsx";
import type { Band, Row, RowItem as RowItemData } from "./index.tsx";

interface RowsInternal {
	drawn: Drawn<readonly Row[]>;
	more?: Query<unknown>;
	box?: RefObject<HTMLElement | null>;
	tail?: boolean;
	groups?: readonly Band[];
	counted?: boolean;
	paint?: Row;
	movable?: Movable;
}

const PAINTED: RowItemData = { key: "", title: "", facts: [""] };

export const WAITING: Drawn<readonly Row[]> = {
	painted: true,
	phase: "waiting",
};

const NOOP = () => undefined;

const PAINT_ACT = { icon: "Circle", label: "", onAct: NOOP } as const;

function factShape(fact: unknown): unknown {
	if (isSelection(fact)) return "";
	if (isStatusFact(fact)) return { tone: "done" };
	if (isWarningFact(fact)) return { warning: "" };
	return typeof fact === "object" && fact !== null && !Array.isArray(fact)
		? undefined
		: "";
}

function paintRow(row: Row): Row {
	if (!isList(row)) return { key: "", path: "", added: 0, removed: 0 };
	const title = row.title;
	const facts = row.facts;
	return {
		key: "",
		title:
			title === undefined
				? undefined
				: isSelection(title)
					? ""
					: isStatusFact(title)
						? { tone: "done" }
						: isCopy(title)
							? { code: "", copy: true }
							: "",
		label: row.label === undefined ? undefined : "",
		leading: row.leading,
		facts:
			facts === undefined
				? undefined
				: isSelection(facts)
					? [""]
					: (facts.map(factShape).filter((one) => one !== undefined) as never),
		line: row.line === undefined ? undefined : "",
		trailing:
			row.trailing === undefined
				? undefined
				: "value" in row.trailing
					? { value: "" }
					: { age: "" },
		lock: row.lock === undefined ? undefined : "",
		act: row.act === undefined ? undefined : PAINT_ACT,
		more:
			row.more === undefined ? undefined : [{ key: "painted", ...PAINT_ACT }],
		switch: row.switch && { checked: false, onChange: NOOP },
		pick: row.pick && { label: "", options: [], onChange: NOOP },
		wrap: row.wrap,
		dim: row.dim,
	};
}

export const isList = <V extends string | null, Q>(
	item: Row<V, Q>,
): item is RowItemData<V, Q> => !("path" in item);
/** A row's key in its sheet: its `key`, else its label's text, else its title's words. */
export const keyOf = (item: Row) => {
	if (item.key !== undefined) return item.key;
	if (isList(item)) {
		if (typeof item.label === "string") return item.label;
		if (item.label) return item.label.code;
		const { title } = item;
		if (Array.isArray(title) || isRun(title)) return partText(title);
	}
	return "";
};
const childrenOf = (item: Row) => (isList(item) ? item.children : undefined);

const GROUP_TREE = "flex flex-col";

interface TreeNav {
	onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
	onFocus: (event: FocusEvent<HTMLElement>) => void;
}

/** The rows of a Section's sheet, of whatever kinds, with its bands and its tree. Outside the package's exports: `drawn` is the Section's alone. */
export function Rows(props: RowsInternal) {
	const at = useRoute();
	const [folded, setFolded] = useState<readonly string[]>([]);
	const [active, setActive] = useState<string>();
	const fold = useCallback(
		(key: string) => setFolded((keys) => toggled(keys, key)),
		[],
	);
	const own = useRef<HTMLDivElement>(null);
	const box = props.box ?? own;
	const treeBox = useRef<HTMLDivElement>(null);
	const [wanted, setWanted] = useState<{ key: string }>();
	useLayoutEffect(() => {
		if (!wanted) return;
		treeBox.current
			?.querySelectorAll<HTMLElement>('[role="treeitem"]')
			.forEach((each) => {
				if (each.dataset.key === wanted.key) each.focus();
			});
	}, [wanted]);
	const { drawn } = props;
	const painted = drawn.painted;
	const last = useRef<{ count: number; row: Row }>(undefined);
	useEffect(() => {
		const [first] = drawn.painted ? [] : drawn.value;
		if (!drawn.painted && first)
			last.current = { count: drawn.value.length, row: paintRow(first) };
	}, [drawn]);
	const loaded: readonly Row[] = drawn.painted
		? Array.from(
				{
					length: Math.min(last.current?.count ?? PAINT_ROWS, VIRTUAL_FROM - 1),
				},
				() => props.paint ?? last.current?.row ?? PAINTED,
			)
		: drawn.value;
	const groups = painted ? undefined : props.groups;
	const rank = (item: Row) =>
		groups?.findIndex(
			(each) => each.key === (isList(item) ? item.group : undefined),
		) ?? -1;
	const items: readonly Row[] = groups
		? [...loaded].sort((a, b) => rank(a) - rank(b))
		: loaded;
	const tree = !painted && items.some((item) => childrenOf(item) !== undefined);
	const arrived = useArrivals(painted ? [] : items.map(keyOf), !painted);
	const paintedAt = (index: number) => (painted ? index : undefined);
	const keyAt = (index: number) =>
		painted ? `waiting-${index}` : keyOf(items[index] as Row);
	const visible = tree
		? treeRows(items, { key: keyOf, children: childrenOf }, folded)
		: undefined;
	const entries = sheetEntries(
		visible
			? visible.map((each) => ({
					key: each.key,
					depth: each.depth,
					group: each.depth === 0 ? rank(each.item) : -1,
				}))
			: items.map((item, index) => ({
					key: keyAt(index),
					depth: 0,
					group: rank(item),
				})),
		groups,
		props.counted === true,
	);
	const reach = useReach(entries.length);
	const rowOf = (
		item: Row,
		key: string,
		index: number | undefined,
		place?: Omit<
			ComponentProps<typeof RowItem>,
			"item" | "id" | "painted" | "arrived"
		>,
	) => {
		if (!isList(item))
			return (
				<FileRowItem key={key} item={item} index={index} painted={painted} />
			);
		return (
			<RowItem
				key={key}
				id={key}
				{...place}
				item={item}
				index={index}
				painted={painted}
				arrived={arrived.has(key)}
			/>
		);
	};
	const frame = (
		rowAt: (index: number) => ReactElement,
		nav?: TreeNav,
		keep?: number,
	) => {
		const entryAt = (at: number) => {
			const entry = entries[at] as SheetEntry;
			if (entry.kind === "row") return rowAt(entry.index);
			const group = groups?.[entry.index] as Band;
			return (
				<BandHead
					key={entry.key}
					label={group.label}
					count={entry.count}
					act={group.act}
				/>
			);
		};
		const rows = () =>
			Array.from({ length: entries.length }, (_, at) => entryAt(at));
		if (props.tail) return <ListedRoute value={at}>{rows()}</ListedRoute>;
		const more =
			props.more && !painted ? (
				<MoreRow
					read={props.more}
					empty={items.length === 0}
					inset
					scrolled={reach.reached}
					paint={() => (
						<Rows
							{...props}
							more={undefined}
							tail={!nav}
							paint={props.paint ?? (items[0] && paintRow(items[0]))}
							drawn={WAITING}
						/>
					)}
				/>
			) : null;
		const shown = (
			<Window
				count={entries.length}
				keyOf={(at) => (entries[at] as SheetEntry).key}
				row={entryAt}
				box={nav ? treeBox : box}
				keep={
					keep === undefined
						? undefined
						: entries.findIndex(
								(entry) => entry.kind === "row" && entry.index === keep,
							)
				}
				onRange={(indices) => reach.onLast(indices.at(-1) ?? -1)}
			/>
		);
		const stand: ReactNode = nav ? (
			<div
				ref={treeBox}
				role="tree"
				onKeyDown={nav.onKeyDown}
				onFocus={nav.onFocus}
				className={cn(GROUP_TREE, TREE_DIVIDER)}
			>
				{shown}
			</div>
		) : (
			shown
		);
		return (
			<ListedRoute value={at}>
				{stand}
				{more}
			</ListedRoute>
		);
	};
	if (!visible) {
		return frame((index) =>
			rowOf(
				items[index] as Row,
				keyAt(index),
				paintedAt(index),
				props.movable && {
					movable: props.movable,
					edge: edgeOf(index, items.length),
				},
			),
		);
	}
	const stop = treeStop(visible, active);
	const indexOf = (target: HTMLElement) => {
		const key = target.closest<HTMLElement>('[role="treeitem"]')?.dataset.key;
		return visible.findIndex((each) => each.key === key);
	};
	const nav: TreeNav = {
		onKeyDown: (event) => {
			const target = event.target as HTMLElement;
			if (target.getAttribute("role") !== "treeitem") return;
			const move = treeMove(visible, indexOf(target), event.key);
			if (!move) return;
			event.preventDefault();
			if ("focus" in move) {
				setActive(visible[move.focus]?.key);
				setWanted({ key: visible[move.focus]?.key as string });
			} else setFolded((keys) => folding(keys, move.fold, move.open));
		},
		onFocus: (event) => {
			const target = event.target as HTMLElement;
			if (!target.closest('[role="treeitem"]')) return;
			setActive(visible[indexOf(target)]?.key);
		},
	};
	return frame(
		(index) => {
			const each = visible[index] as (typeof visible)[number];
			return rowOf(each.item, each.key, undefined, {
				fold,
				depth: each.depth,
				under: visible[index + 1]?.depth ?? 0,
				size: each.size,
				place: each.place,
				open: each.branch ? each.open : undefined,
				tabbable: index === stop,
			});
		},
		nav,
		stop,
	);
}
