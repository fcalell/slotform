import type {
	DragSource,
	Fact,
	TableColumn,
} from "@slotform/ui-core/descriptors";
import {
	type Chooser,
	changeMeta,
	chipOf,
	chooseReason,
	firstDirection,
	isChangeCell,
	isStatusFact,
	nextSort,
	type Sort,
	touchFacts,
	touchNamed,
} from "@slotform/ui-core/list-state";
import { useWords } from "@slotform/ui-core/react/words";
import type { Query } from "@slotform/ui-core/read";
import { useRef } from "react";
import { MoreRow } from "../../../lib/more.tsx";
import type { Movable } from "../../../lib/reorder.ts";
import { SheetCard } from "../../atoms/section/card.tsx";
import { HeldPick } from "../picker/body.tsx";
import { RowTrigger } from "../picker/row.tsx";
import type { RowItem } from "../section/index.tsx";
import { Rows, WAITING } from "../section/rows.tsx";
import { BAR, carried, type Entry, FORM } from "./cell.tsx";
import { kindOf, shown } from "./kinds.tsx";

export function Phone(props: {
	columns: readonly TableColumn[];
	rows: readonly Entry[];
	sort: Sort | undefined;
	onSort: (sort: Sort) => void;
	selected: string | undefined;
	current: string | undefined;
	onOpen: ((id: string) => void) | undefined;
	chooser: Chooser | undefined;
	painted: boolean;
	more: Query<unknown> | undefined;
	drag: DragSource | undefined;
	movable: Movable | undefined;
	label: string | undefined;
}) {
	const words = useWords();
	const { columns, sort, chooser, onOpen, painted } = props;
	const box = useRef<HTMLDivElement>(null);
	const [leading, ...rest] = columns;
	const slot = (column: TableColumn) => kindOf(column).phone;
	const statuses = rest.filter((column) => slot(column) === "status");
	const chip = rest.find((column) => slot(column) === "chip");
	const trailing = rest.find((column) => slot(column) === "trailing");
	const meta = rest.filter(
		(column) =>
			slot(column) !== "status" && column !== chip && column !== trailing,
	);
	const sentence = (column: TableColumn) =>
		slot(column) === "line" || column.wrap === true;
	const lined = meta.some(sentence);
	const stated = meta.filter((column) => column.wrap !== true);
	const named = touchNamed(stated);
	const sortable = columns.filter((column) => column.sortable);
	const sortedBy = sortable.find((column) => column.key === sort?.key);
	const arrow = sort?.direction === "ascending" ? "ArrowUp" : "ArrowDown";
	const cell = (record: Entry, column: TableColumn) => record.cells[column.key];

	const paint: RowItem = {
		key: "",
		title: "",
		leading: chooser
			? { check: { checked: false, onChange: () => undefined } }
			: undefined,
		facts: [
			...statuses.map(() => ({ tone: "done" as const, label: "" })),
			...(chip?.kind === "chip" ? [{ family: chip.family, label: "" }] : []),
			...stated.filter((column) => column.kind !== "change").map(() => ""),
		],
		line: lined ? "" : undefined,
		trailing: trailing ? { age: "" } : undefined,
	};

	const rowOf = (record: Entry): RowItem => {
		const facts: Fact[] = [];
		for (const status of statuses) {
			const at = cell(record, status);
			if (isStatusFact(at)) {
				const word = at.label ?? words[at.tone];
				facts.push({
					tone: at.tone,
					label: statuses.length > 1 ? `${status.label}: ${word}` : word,
				});
			}
		}
		if (record.warning !== undefined) facts.push({ warning: record.warning });
		if (chip?.kind === "chip") {
			const mark = chipOf(chip, cell(record, chip));
			if (mark) facts.push(mark);
		}
		const long: string[] = [];
		if (stated.length || chooser) {
			const parts = stated
				.filter((column) => !isChangeCell(cell(record, column)))
				.map((column) => {
					const at = cell(record, column);
					const word =
						at === null || at === undefined
							? ""
							: (kindOf(column).fact?.(column, at) ?? shown(column, at));
					return named.has(column.key) && word !== ""
						? `${column.label}: ${word}`
						: word;
				})
				.filter((part) => part !== "");
			const moved =
				record.blocked === undefined ? chooseReason(record) : undefined;
			const split = touchFacts(parts, moved);
			facts.push(...split.facts);
			long.push(...split.said);
		}
		const sentences = () =>
			meta
				.filter(sentence)
				.map((column) => {
					const at = cell(record, column);
					return isChangeCell(at) ? changeMeta(at, words) : shown(column, at);
				})
				.filter((part) => part !== "");
		let age: { age: string } | undefined;
		const when = trailing && cell(record, trailing);
		if (typeof when === "string") age = { age: when };
		let said: string | undefined;
		if (lined) said = [...long, ...sentences()].join("; ");
		else if (long.length > 0) said = long.join("; ");
		return {
			key: record.id,
			title: leading ? shown(leading, cell(record, leading)) : record.id,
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
			line: said === "" ? undefined : said,
			trailing: age,
			change: record.change,
			href: record.href,
			act: record.act,
			more: record.more,
			drag: props.drag
				? carried(props.drag.kind, chooser, record.id)
				: undefined,
			drop: record.drop,
			selected:
				record.id === props.selected ||
				record.id === props.current ||
				undefined,
			onOpen: onOpen ? () => onOpen(record.id) : undefined,
		};
	};

	const list = (
		<>
			{sortable.length ? (
				<div className={BAR}>
					<HeldPick<string>
						label={words.sort}
						options={sortable.map((column) => ({
							value: column.key,
							label: column.label,
							leading: column === sortedBy ? { icon: arrow } : undefined,
						}))}
						value={sortedBy?.key}
						onChange={(key: string) => {
							const column = sortable.find((each) => each.key === key);
							if (column)
								props.onSort(
									nextSort(sort, column) ?? {
										key,
										direction: firstDirection(column),
									},
								);
						}}
						trigger={(face) => <RowTrigger face={face} label={words.sort} />}
					/>
				</div>
			) : null}
			<SheetCard box={box}>
				<Rows
					drawn={
						painted
							? WAITING
							: {
									painted: false,
									value: props.rows.map(rowOf),
								}
					}
					box={box}
					movable={props.movable}
					paint={paint}
				/>
				{props.more ? (
					<MoreRow
						read={props.more}
						empty={props.rows.length === 0}
						inset
						paint={() => <Rows drawn={WAITING} tail paint={paint} />}
					/>
				) : null}
			</SheetCard>
		</>
	);
	if (!props.label) return <div className={FORM}>{list}</div>;
	return (
		// biome-ignore lint/a11y/useSemanticElements: a named list of rows, not a form's controls
		<div className={FORM} role="group" aria-label={props.label}>
			{list}
		</div>
	);
}
