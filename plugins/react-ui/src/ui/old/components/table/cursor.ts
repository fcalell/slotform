import type { TableColumn } from "@slotform/ui-core/descriptors";
import { stepOf } from "@slotform/ui-core/drag";
import {
	alongRows,
	type Chooser,
	type Cursor,
	moveCursor,
	pageRows,
	rangeIds,
} from "@slotform/ui-core/list-state";
import {
	type FocusEvent,
	type KeyboardEvent,
	type RefObject,
	use,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { type Movable, stepKey } from "../../../lib/reorder.ts";
import { Scroller } from "../../../lib/window.tsx";
import { cellAt, type Entry, placeOf, SELECT } from "./cell.tsx";

const TICK = Symbol("tick");
const ACTS = Symbol("acts");

interface Spot {
	id: string | undefined;
	stop: string | symbol | undefined;
	place: Cursor;
}

export function cellIn(
	frame: RefObject<HTMLElement | null>,
	target: EventTarget,
): HTMLElement | null {
	if (!(target instanceof Element)) return null;
	const cell = target.closest<HTMLElement>(SELECT.cell);
	return cell && frame.current?.contains(cell) ? cell : null;
}

const pressIn = (cell: HTMLElement, control: string) =>
	cell.closest("tr")?.querySelector<HTMLElement>(control)?.click();

export function useCursor(grid: {
	frame: RefObject<HTMLElement | null>;
	rows: readonly (Entry | undefined)[];
	columns: readonly TableColumn[];
	ticks: boolean;
	acting: boolean;
	chooser: Chooser | undefined;
	movable: Movable | undefined;
	opens: boolean;
	open: (row: Entry) => void;
}) {
	const { frame, rows, columns, chooser, movable } = grid;
	const scroll = use(Scroller);
	const stops: readonly (string | symbol)[] = [
		...(grid.ticks ? [TICK] : []),
		...columns.map((column) => column.key),
		...(grid.acting ? [ACTS] : []),
	];
	const shift = grid.ticks ? 1 : 0;
	const places = useMemo(
		() =>
			new Map(
				rows.flatMap((row, place): [string, number][] =>
					row ? [[row.id, place]] : [],
				),
			),
		[rows],
	);
	const indexOf = (id: string | undefined) => places.get(id ?? "") ?? -1;
	const [spot, setSpot] = useState<Spot>();
	const [wanted, setWanted] = useState<Cursor>();
	const run = useRef<{ from: number; to: number }>(undefined);
	const found = {
		row: indexOf(spot?.id),
		column: spot?.stop === undefined ? -1 : stops.indexOf(spot.stop),
	};
	const fallback = spot?.place ?? { row: 0, column: 0 };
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
	const wantedId = wanted ? rows[wanted.row]?.id : undefined;
	useLayoutEffect(() => {
		if (!wanted) return;
		const cell = frame.current?.querySelector<HTMLElement>(
			cellAt(wantedId ?? "", wanted.column),
		);
		if (!cell) return;
		if (wanted.column <= shift) {
			cell.focus();
			return;
		}
		cell.focus({ preventScroll: true });
		cell.scrollIntoView({ block: "nearest", inline: "nearest" });
	}, [wanted, wantedId]);

	const moveTo = (row: number, column: number) =>
		setSpot({ id: rows[row]?.id, stop: stops[column], place: { row, column } });
	const endRun = () => {
		run.current = undefined;
	};
	const tick = (row: Entry, on: boolean) => {
		endRun();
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

	const onFocus = (event: FocusEvent) => {
		const cell = cellIn(frame, event.target);
		if (!cell) return;
		const { id, column } = placeOf(cell);
		const row = indexOf(id);
		if (row < 0) return;
		if (row !== at.row || column !== at.column) moveTo(row, column);
	};

	const onKeyDown = (event: KeyboardEvent) => {
		const cell = cellIn(frame, event.target);
		if (!cell) return;
		const { id, column } = placeOf(cell);
		const row = indexOf(id);
		const record = rows[row];
		if (!record) return;
		const field = columns[column - shift];
		const step = movable && stepKey(event);
		if (movable && step) {
			event.preventDefault();
			const moved = stepOf(movable.ids(), record.id, step);
			if (moved) {
				movable.move(record.id, moved);
				setWanted({ row: moved.index, column });
			}
			return;
		}
		if (
			event.key === "ContextMenu" ||
			(event.shiftKey && event.key === "F10")
		) {
			event.preventDefault();
			pressIn(cell, SELECT.more);
			return;
		}
		const to = moveCursor(event.key, { row, column }, event.ctrlKey, {
			rows: rows.length,
			columns: stops.length,
			page: pageRows(
				scroll?.holder.current?.clientHeight ?? window.innerHeight,
				cell.closest("tr")?.getBoundingClientRect().height ?? 0,
			),
		});
		if (to) {
			event.preventDefault();
			if (chooser && event.shiftKey && alongRows(event.key))
				extend(row, to.row);
			else endRun();
			moveTo(to.row, to.column);
			setWanted(to);
			return;
		}
		if (event.target !== cell) return;
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		const enter = event.key === "Enter";
		const space = event.key === " ";
		const x = event.key.toLowerCase() === "x";
		const toggle = () => {
			event.preventDefault();
			if (record.blocked === undefined)
				tick(record, !chooser?.ticked(record.id));
		};
		if (stops[column] === ACTS) {
			if (!enter && !space) return;
			event.preventDefault();
			pressIn(cell, record.act ? SELECT.act : SELECT.more);
			return;
		}
		const runsAct =
			event.shiftKey ||
			(field !== undefined && !grid.opens && record.href === undefined);
		if (enter && record.act && runsAct) {
			event.preventDefault();
			pressIn(cell, SELECT.act);
			return;
		}
		if (!field) {
			if (enter || space || x) toggle();
			return;
		}
		if (chooser && (x || space)) {
			toggle();
			return;
		}
		if (!enter) return;
		event.preventDefault();
		const link = cell.querySelector("a");
		if (link) link.click();
		else grid.open(record);
	};

	return { at, onFocus, onKeyDown, tick, endRun };
}
