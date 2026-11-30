import { Field } from "@base-ui/react/field";
import { cn } from "@slotform/ui-core/cn";
import type {
	Dragged,
	IconLinkAct,
	TableColumn,
} from "@slotform/ui-core/descriptors";
import {
	type Chooser,
	chooseReason,
	isEnd,
	type TableRecord,
} from "@slotform/ui-core/list-state";
import { useWords } from "@slotform/ui-core/react/words";
import { ROW_ACTS, ROW_CURRENT_BAR } from "@slotform/ui-core/roster/row";
import {
	CENTRED,
	CHOSEN_PRESS_WASH,
	FIGURES,
	PRESS_WASH,
	text,
} from "@slotform/ui-core/roster/shared";
import {
	TABLE_CELL,
	TABLE_FROZEN,
	TABLE_NAME,
	tableFrozenCell,
	tableRow,
} from "@slotform/ui-core/roster/table";
import { textStrong } from "@slotform/ui-core/roster/text";
import type { MouseEvent } from "react";
import { WarningMark } from "../../atoms/row/marks.tsx";
import { ChangeMark } from "../../atoms/status/change.tsx";
import { HeldCheckbox } from "../../atoms/switch/checkbox.tsx";
import type { IconAct, MenuEntry } from "../../lib/act.ts";
import { useOffers } from "../../lib/drag.ts";
import { follow } from "../../lib/navigate.ts";
import { NOOP } from "../../lib/noop.ts";
import { Painted } from "../../lib/paint.tsx";
import { type Edge, type Movable, movesOf } from "../../lib/reorder.ts";
import { IconActFace } from "../button/face.tsx";
import { MenuBase } from "../menu/base.tsx";
import { kindOf, shown, VALUE } from "./kinds.tsx";

export type Entry = TableRecord<IconAct | IconLinkAct, MenuEntry>;

export interface RowActions {
	click: (event: MouseEvent, row: Entry) => void;
	tick: (row: Entry, on: boolean) => void;
	dragged: (id: string) => Dragged;
}

export type Side = "tick" | "lead" | "after-tick" | "acts";

const SIDE: Record<Side, string> = {
	tick: "left-0",
	lead: "left-0",
	"after-tick": "left-target",
	acts: "right-0",
};

const EDGE = {
	tick: "none",
	lead: "end",
	"after-tick": "end",
	acts: "start",
} as const satisfies Record<Side, string>;

const ROW = "data-row";
const COLUMN = "data-column";
const CHOOSE = "data-choose";
const ACTS = "data-acts";
const ACT = "data-act";
const MORE = "data-more";

export const SELECT = {
	cell: `td[${ROW}]`,
	controls: `td[${CHOOSE}], td[${ACTS}]`,
	act: `[${ACT}] :is(button, a)`,
	more: `[${MORE}] button`,
};

export const cellAt = (id: string, column: number) =>
	`td[${ROW}="${CSS.escape(id)}"][${COLUMN}="${column}"]`;

export const placeOf = (cell: Element) => ({
	id: cell.getAttribute(ROW) ?? undefined,
	column: Number(cell.getAttribute(COLUMN)),
});

const at = (row: Entry, place: number) => ({
	[ROW]: row.id,
	[COLUMN]: place,
});

export const FORM = "flex flex-col grow";
export const BAR = "flex items-center justify-end";
export const RING =
	"in-data-[modality=keyboard]:focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";
const BODY_CELL = cn(FIGURES, "p-0", RING);
export const TICK_BOX = "flex items-center justify-center";
export const CELL_END = "justify-end";
const FLOOR = "min-h-row";
const TALL = "min-h-[calc(var(--spacing-row)+var(--leading-meta))]";
const CELL = "flex items-center gap-gap min-w-0";
const ACT_REGION =
	"flex shrink-0 items-center justify-center w-target group-hover/row:*:text-ink-body group-focus-within/row:*:text-ink-body";
const ACTS_LINE = "flex items-center h-line-body";
const REASON_STACK = "flex flex-col min-w-0";
const CHANGE_LEAD = "flex items-start min-w-0";
const MARK_LINE = "flex shrink-0 items-center h-line-body";
export const WASH = {
	rest: {
		press: PRESS_WASH,
		active: "has-[:focus-visible]:bg-wash-hover",
		frozenPress: "group-hover/row:bg-wash-hover group-active/row:bg-wash-press",
		frozenActive: "group-has-[:focus-visible]/row:bg-wash-hover",
	},
	chosen: {
		press: CHOSEN_PRESS_WASH,
		active: "has-[:focus-visible]:bg-wash-selected-hover",
		frozenPress:
			"group-hover/row:bg-wash-selected-hover group-active/row:bg-wash-press",
		frozenActive: "group-has-[:focus-visible]/row:bg-wash-selected-hover",
	},
};

export const pinned = (side: Side) =>
	cn(TABLE_FROZEN, "sticky z-1", SIDE[side]);

export const frozenEdge = (side: Side) =>
	tableFrozenCell({ state: "rest", edge: EDGE[side] });

interface RowLook {
	chosen: boolean;
	opens: boolean;
}

const frozen = (side: Side, look: RowLook) => {
	const wash = WASH[look.chosen ? "chosen" : "rest"];
	return cn(
		pinned(side),
		tableFrozenCell({
			state: look.chosen ? "selected" : "rest",
			edge: EDGE[side],
		}),
		look.opens && wash.frozenPress,
		wash.frozenActive,
	);
};

interface Placed {
	row: Entry;
	place: number;
	here: boolean;
}

export function TickCell(
	props: Placed & {
		name: string;
		ticked: boolean;
		current: boolean;
		look: RowLook;
		actions: RowActions;
	},
) {
	const { row, actions } = props;
	return (
		<td
			{...at(row, props.place)}
			{...{ [CHOOSE]: "" }}
			tabIndex={props.here ? 0 : -1}
			className={cn(
				BODY_CELL,
				props.current && ROW_CURRENT_BAR,
				frozen("tick", props.look),
			)}
		>
			{/* biome-ignore lint/a11y/noLabelWithoutControl: the Checkbox inside is its control */}
			<label
				className={cn(TICK_BOX, chooseReason(row) === undefined ? FLOOR : TALL)}
			>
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

export function ActsCell(
	props: Placed & {
		name: string;
		look: RowLook;
		hasAct: boolean;
		menu: boolean;
		kind: string | undefined;
		movable: Movable | undefined;
		edge: Edge | undefined;
		actions: RowActions;
	},
) {
	const { row, actions } = props;
	const words = useWords();
	const offers = useOffers(props.kind, () => actions.dragged(row.id));
	const moves = props.movable
		? movesOf(words, props.movable, row.id, props.edge)
		: [];
	const items: MenuEntry[] = [...(row.more ?? []), ...offers, ...moves];
	const face = row.act ? <IconActFace act={row.act} tabIndex={-1} /> : null;
	const menu = items.length ? (
		<MenuBase
			label={`${words.more} ${props.name}`}
			title={props.name}
			items={items}
			tabIndex={-1}
		/>
	) : null;
	const act = props.hasAct ? (
		<span {...{ [ACT]: "" }} className={ACT_REGION}>
			{face}
		</span>
	) : null;
	const more = props.menu ? (
		<span {...{ [MORE]: "" }} className={ACT_REGION}>
			{menu}
		</span>
	) : null;
	return (
		<td
			{...at(row, props.place)}
			{...{ [ACTS]: "" }}
			tabIndex={props.here ? 0 : -1}
			className={cn(BODY_CELL, frozen("acts", props.look))}
		>
			<div className={cn(TICK_BOX, FLOOR)}>
				<span className={cn(ACTS_LINE, ROW_ACTS)}>
					{act}
					{more}
				</span>
			</div>
		</td>
	);
}

const STRONG = cn(text({ role: "body" }), textStrong({ role: "body" }), VALUE);

function Name(props: { row: Entry; name: string }) {
	const { row } = props;
	const reason = chooseReason(row);
	const name =
		row.href !== undefined ? (
			<a href={row.href} onClick={follow} tabIndex={-1} className={STRONG}>
				{props.name}
			</a>
		) : (
			<span className={STRONG}>{props.name}</span>
		);
	const line =
		row.warning === undefined ? (
			name
		) : (
			<span className={cn(TABLE_NAME, CENTRED)}>
				{name}
				<WarningMark label={row.warning} />
			</span>
		);
	const stack =
		reason === undefined ? (
			line
		) : (
			<span className={REASON_STACK}>
				{line}
				<span className={cn(text({ role: "meta" }), VALUE)}>{reason}</span>
			</span>
		);
	if (row.change === undefined) return stack;
	return (
		<span className={cn(TABLE_NAME, CHANGE_LEAD)}>
			<span className={MARK_LINE}>
				<ChangeMark kind={row.change} />
			</span>
			{stack}
		</span>
	);
}

export function LeadCell(
	props: Placed & {
		column: TableColumn;
		name: string;
		side: Side;
		current: boolean;
		look: RowLook;
	},
) {
	const { row, column } = props;
	const cell = row.cells[column.key];
	return (
		<td
			{...at(row, props.place)}
			tabIndex={props.here ? 0 : -1}
			className={cn(
				BODY_CELL,
				props.current && ROW_CURRENT_BAR,
				frozen(props.side, props.look),
			)}
		>
			<div
				className={cn(
					TABLE_CELL,
					CELL,
					isEnd(column) && CELL_END,
					chooseReason(row) === undefined ? FLOOR : TALL,
				)}
			>
				{cell === null || cell === undefined ? null : (
					<Name row={row} name={props.name} />
				)}
			</div>
		</td>
	);
}

export function Cell(props: Placed & { column: TableColumn }) {
	const { row, column } = props;
	const cell = row.cells[column.key];
	return (
		<td
			{...at(row, props.place)}
			tabIndex={props.here ? 0 : -1}
			className={BODY_CELL}
		>
			<div className={cn(TABLE_CELL, CELL, isEnd(column) && CELL_END, FLOOR)}>
				{cell === null || cell === undefined
					? null
					: kindOf(column).cell(column, cell)}
			</div>
		</td>
	);
}

export function PaintedRow(props: {
	index: number;
	columns: readonly TableColumn[];
	lead: Side;
	ticks: boolean;
	acts: boolean;
}) {
	const [first, ...rest] = props.columns;
	const box = (column: TableColumn) =>
		cn(TABLE_CELL, FLOOR, CELL, isEnd(column) && CELL_END);
	return (
		<tr inert className={tableRow({ state: "rest" })}>
			{props.ticks ? (
				<td className={cn(BODY_CELL, pinned("tick"))}>
					<div className={cn(TICK_BOX, FLOOR, frozenEdge("tick"))}>
						<HeldCheckbox checked={false} onChange={NOOP} label="" painted />
					</div>
				</td>
			) : null}
			{first ? (
				<td className={cn(BODY_CELL, pinned(props.lead))}>
					<div className={cn(box(first), frozenEdge(props.lead))}>
						<span className={STRONG}>
							<Painted role="name" at={props.index} />
						</span>
					</div>
				</td>
			) : null}
			{rest.map((column, place) => (
				<td key={column.key} className={BODY_CELL}>
					<div className={box(column)}>
						{kindOf(column).paint(column, props.index + place + 1)}
					</div>
				</td>
			))}
			{props.acts ? (
				<td className={cn(BODY_CELL, pinned("acts"))}>
					<div className={cn(TICK_BOX, FLOOR, frozenEdge("acts"))} />
				</td>
			) : null}
		</tr>
	);
}

export const nameOf = (columns: readonly TableColumn[], row: Entry) => {
	const lead = columns[0];
	return lead ? shown(lead, row.cells[lead.key]) : "";
};

export const carried = (
	kind: string,
	chooser: Chooser | undefined,
	id: string,
): Dragged => ({
	kind,
	picked: chooser?.ticked(id) ? chooser.pick : { ids: [id] },
});
