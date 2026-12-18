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
	isTouchSplit,
	nextSort,
	type Sort,
	touchFacts,
	touchNamed,
} from "@slotform/ui-core/list-state";
import { painting } from "@slotform/ui-core/paint";
import { useWords } from "@slotform/ui-core/react/words";
import { placeholderData, type Query } from "@slotform/ui-core/read";
import { useRef } from "react";
import { SheetCard } from "../../atoms/section/card.tsx";
import { MoreRow } from "../../lib/more.tsx";
import type { Movable } from "../../lib/reorder.ts";
import { HeldPick } from "../picker/body.tsx";
import { RowTrigger } from "../picker/row.tsx";
import type { RowItem } from "../section/index.tsx";
import { Rows } from "../section/rows.tsx";
import { BAR, carried, type Entry, FORM } from "./cell.tsx";
import { kindOf, shown } from "./kinds.tsx";

const WAITING = {
	painted: true,
	phase: "waiting",
	value: placeholderData(),
} as const;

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
	blank: Entry | undefined;
	drag: DragSource | undefined;
	movable: Movable | undefined;
	label: string | undefined;
}) {
	const words = useWords();
	const { columns, sort, chooser, onOpen, painted, blank } = props;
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

	const rowOf = (record: Entry, painted: boolean): RowItem => {
		const facts: Fact[] = [];
		for (const status of statuses) {
			const at = cell(record, status);
			if (painted) facts.push({ tone: "done", label: "" });
			else if (isStatusFact(at)) {
				const word = at.label ?? words[at.tone];
				facts.push({
					tone: at.tone,
					label: statuses.length > 1 ? `${status.label}: ${word}` : word,
				});
			}
		}
		if (record.warning !== undefined) facts.push({ warning: record.warning });
		if (chip?.kind === "chip") {
			const mark = painted
				? { family: chip.family, label: "" }
				: chipOf(chip, cell(record, chip));
			if (mark) facts.push(mark);
		}
		const long: string[] = [];
		if (stated.length || chooser) {
			const split = painting(
				painted,
				(one: Entry) => {
					const parts = stated
						.filter((column) => !isChangeCell(cell(one, column)))
						.map((column) => {
							const at = cell(one, column);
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
						one.blocked === undefined ? chooseReason(one) : undefined;
					const split = touchFacts(parts, moved);
					return split.facts.length || split.said.length ? split : undefined;
				},
				record,
			);
			if (isTouchSplit(split)) {
				facts.push(...split.facts);
				long.push(...split.said);
			} else if (split !== undefined) facts.push("");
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
		if (trailing && painted) age = { age: "" };
		else if (typeof when === "string") age = { age: when };
		let said: string | undefined;
		if (lined && painted) said = "";
		else if (lined) said = [...long, ...sentences()].join("; ");
		else if (!painted && long.length > 0) said = long.join("; ");
		return {
			key: record.id,
			title: painting(
				painted,
				(one: Entry) => (leading ? shown(leading, cell(one, leading)) : one.id),
				record,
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
			trailing: age,
			change: record.change,
			href: record.href,
			act: record.act,
			more: record.more,
			drag:
				painted || !props.drag
					? undefined
					: carried(props.drag.kind, chooser, record.id),
			drop: record.drop,
			selected:
				record.id === props.selected ||
				record.id === props.current ||
				undefined,
			onOpen: onOpen ? () => onOpen(record.id) : undefined,
		};
	};

	const first = props.rows[0];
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
									value: props.rows.map((one) => rowOf(one, false)),
								}
					}
					box={box}
					movable={props.movable}
					paint={painted && first ? rowOf(first, true) : undefined}
				/>
				{props.more && blank ? (
					<MoreRow
						read={props.more}
						empty={props.rows.length === 0}
						inset
						paint={() => (
							<Rows drawn={WAITING} tail paint={rowOf(blank, true)} />
						)}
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
