import { cn } from "@slotform/ui-core/cn";
import type { TableCell, TableColumn } from "@slotform/ui-core/descriptors";
import {
	changeKind,
	chipOf,
	isChangeCell,
	isStatusFact,
	shown as shownWith,
} from "@slotform/ui-core/list-state";
import type { PaintRole } from "@slotform/ui-core/paint";
import { useClock } from "@slotform/ui-core/react/clock";
import { text } from "@slotform/ui-core/roster/shared";
import { TABLE_CHANGE, tableChangeValue } from "@slotform/ui-core/roster/table";
import type { ReactNode } from "react";
import { ChipBase } from "../../atoms/chip/base.tsx";
import { Icon } from "../../atoms/icon/index.tsx";
import { StatusBase } from "../../atoms/status/base.tsx";
import { age } from "../../lib/age.ts";
import { Painted } from "../../lib/paint.tsx";

export const VALUE = "truncate";
export const CHANGE = "flex items-center min-w-0";
const WRAP = "break-words hyphens-auto";
const CHANGE_WRAP = cn("flex-1 basis-0 min-w-0", WRAP);

type Role = "body" | "code" | "meta";

type PhoneSlot = "status" | "chip" | "trailing" | "line";

interface Kind {
	cell: (column: TableColumn, cell: NonNullable<TableCell>) => ReactNode;
	paint: (column: TableColumn, at: number) => ReactNode;
	phone?: PhoneSlot;
	fact?: (column: TableColumn, cell: NonNullable<TableCell>) => string;
}

export function shown(column: TableColumn, cell: TableCell | undefined) {
	return shownWith(column, cell, age);
}

function Age(props: { moment: string }) {
	return useClock((now) => age(props.moment, now));
}

function words(
	role: Role,
	paint: PaintRole,
	shift: number,
	wraps: boolean,
): Kind {
	return {
		cell: (column, cell) => (
			<span className={cn(text({ role }), wraps && column.wrap ? WRAP : VALUE)}>
				{shown(column, cell)}
			</span>
		),
		paint: (_, at) => (
			<span className={cn(text({ role }), VALUE)}>
				<Painted role={paint} at={at + shift} />
			</span>
		),
	};
}

function ChangeValue(props: { column: TableColumn; cell: TableCell }) {
	const { column, cell } = props;
	if (!isChangeCell(cell)) return null;
	const kind = changeKind(cell);
	if (kind === undefined) return null;
	const fit = column.wrap ? CHANGE_WRAP : VALUE;
	return (
		<span className={cn(CHANGE, TABLE_CHANGE)}>
			{cell.before !== null && (
				<span
					className={cn(
						tableChangeValue({
							kind: kind === "removed" ? "removed" : "before",
						}),
						fit,
					)}
				>
					{cell.before}
				</span>
			)}
			{kind === "changed" && <Icon name="ArrowRight" fit="meta" />}
			{cell.after !== null && (
				<span
					className={cn(
						tableChangeValue({ kind: kind === "added" ? "added" : "after" }),
						fit,
					)}
				>
					{cell.after}
				</span>
			)}
		</span>
	);
}

function Chip(props: { column: TableColumn; cell: TableCell }) {
	if (props.column.kind !== "chip") return null;
	const chip = chipOf(props.column, props.cell);
	return chip ? <ChipBase family={chip.family} label={chip.label} /> : null;
}

const KINDS: Record<NonNullable<TableColumn["kind"]>, Kind> = {
	text: words("body", "phrase", 1, true),
	source: words("code", "id", 0, true),
	number: {
		...words("body", "figure", 0, false),
		fact: (column, cell) => `${column.label} ${cell}`,
	},
	chip: {
		cell: (column, cell) => <Chip column={column} cell={cell} />,
		paint: (column) =>
			column.kind === "chip" ? (
				<ChipBase family={column.family} label="" painted />
			) : null,
		phone: "chip",
	},
	status: {
		cell: (_, cell) =>
			isStatusFact(cell) ? (
				<StatusBase tone={cell.tone} label={cell.label} />
			) : null,
		paint: () => <StatusBase painted />,
		phone: "status",
	},
	age: {
		cell: (_, cell) => (
			<span className={cn(text({ role: "meta" }), VALUE)}>
				<Age moment={String(cell)} />
			</span>
		),
		paint: (_, at) => (
			<span className={cn(text({ role: "meta" }), VALUE)}>
				<Painted role="figure" at={at} />
			</span>
		),
		phone: "trailing",
	},
	change: {
		cell: (column, cell) => <ChangeValue column={column} cell={cell} />,
		paint: (_, at) => (
			<span className={cn(text({ role: "body" }), VALUE)}>
				<Painted role="phrase" at={at + 1} />
			</span>
		),
		phone: "line",
	},
};

export const kindOf = (column: TableColumn) => KINDS[column.kind ?? "text"];
