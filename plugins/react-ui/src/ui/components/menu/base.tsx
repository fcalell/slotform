import { Dialog } from "@base-ui/react/dialog";
import { Menu as Control } from "@base-ui/react/menu";
import { cn } from "@slotform/ui-core/cn";
import {
	menu,
	menuGlyph,
	menuGroup,
	menuLabel,
} from "@slotform/ui-core/roster/menu";
import { OPTION_ROW } from "@slotform/ui-core/roster/picker";
import { row } from "@slotform/ui-core/roster/row";
import {
	LAYER_POPOVER,
	POPOVER,
	POPOVER_POSITIONER,
	text,
} from "@slotform/ui-core/roster/shared";
import { type KeyboardEvent, type ReactNode, use, useState } from "react";
import { IconButtonBase } from "../../atoms/button/glyph.tsx";
import { Icon } from "../../atoms/icon/index.tsx";
import type { Act, MenuEntry } from "../../lib/act.ts";
import { useAct } from "../../lib/act.ts";
import { expandedTrigger, rememberOpener } from "../../lib/focus.ts";
import { useQuietGuards } from "../../lib/guards.ts";
import { spacing } from "../../lib/measure.ts";
import { useTouch } from "../../lib/media.ts";
import { follow } from "../../lib/navigate.ts";
import { PortalContainer } from "../../lib/portal.ts";
import { SheetHead } from "../sheet/head.tsx";
import { SheetLayer } from "../sheet/layer.tsx";

const POPUP = "flex flex-col outline-none";
const GROUP = "flex flex-col";
const ITEM = "flex items-center focus-visible:-outline-offset-2";
const PRESS = "active:bg-wash-press";
const BUTTON = "text-start focus-visible:bg-wash-hover";
const GLYPH = "flex shrink-0";
const LABEL = "min-w-0 grow truncate";
const LABEL_BLOCKED = "truncate text-ink-disabled";
const TEXT = "flex flex-col min-w-0 grow";

const isBlocked = (item: Pick<MenuEntry, "blocked">) =>
	item.blocked !== undefined;
const destructiveOf = (item: MenuEntry) =>
	"destructive" in item && item.destructive === true;

function groupsOf(items: readonly MenuEntry[]) {
	const placed = items.map((item, at) => ({ item, at }));
	return [
		{
			kind: "acts" as const,
			items: placed.filter(({ item }) => !destructiveOf(item)),
		},
		{
			kind: "destructive" as const,
			items: placed.filter(({ item }) => destructiveOf(item)),
		},
	].filter((group) => group.items.length > 0);
}

type Line = Pick<Act, "label" | "icon" | "blocked" | "destructive">;

function ItemLine(props: { item: Line }) {
	const { item } = props;
	const blocked = isBlocked(item);
	const kind = item.destructive === true ? "destructive" : "act";
	const ink = blocked ? "blocked" : kind;
	return (
		<>
			{item.icon ? (
				<span className={cn(GLYPH, menuGlyph({ kind: ink }))}>
					<Icon name={item.icon} />
				</span>
			) : null}
			{blocked ? (
				<span className={TEXT}>
					<span
						className={cn(
							text({ role: "body" }),
							menuLabel({ kind }),
							LABEL_BLOCKED,
						)}
					>
						{item.label}
					</span>
					<span className={text({ role: "meta" })}>{item.blocked}</span>
				</span>
			) : (
				<span
					className={cn(text({ role: "body" }), menuLabel({ kind }), LABEL)}
				>
					{item.label}
				</span>
			)}
		</>
	);
}

function rowOf(blocked: boolean, highlighted: boolean): string {
	return cn(
		row({ state: highlighted && !blocked ? "highlighted" : "rest" }),
		OPTION_ROW,
		ITEM,
		!blocked && PRESS,
	);
}

const MOVES: Record<string, (at: number, count: number) => number> = {
	ArrowDown: (at, count) => (at + 1) % count,
	ArrowUp: (at, count) => (at <= 0 ? count : at) - 1,
	Home: () => 0,
	End: (_, count) => count - 1,
};

function moveFocus(event: KeyboardEvent<HTMLElement>): void {
	const move = MOVES[event.key];
	if (!move) return;
	const rows = [
		...event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]'),
	];
	const focused = document.activeElement;
	const at = focused instanceof HTMLElement ? rows.indexOf(focused) : -1;
	event.preventDefault();
	rows[move(at, rows.length)]?.focus();
}

function Groups(props: {
	items: readonly MenuEntry[];
	item: (item: MenuEntry, at: number) => ReactNode;
	lead?: ReactNode;
}) {
	const { lead } = props;
	return (
		<>
			{lead ? (
				<div className={cn(menuGroup({ place: "first" }), GROUP)}>{lead}</div>
			) : null}
			{groupsOf(props.items).map((group, index) => (
				<div
					key={group.kind}
					className={cn(
						menuGroup({ place: index === 0 && !lead ? "first" : "after" }),
						GROUP,
					)}
				>
					{group.items.map(({ item, at }) => props.item(item, at))}
				</div>
			))}
		</>
	);
}

/** A pick standing in a menu: its row's words, why it cannot open (a blocked row with the reason under its label), and what opens it, handed the menu's trigger. Outside the package's exports. */
export interface MenuOpens {
	/** The row's words (a short phrase; truncates). */
	label: string;
	/** Why the pick cannot open (a sentence; wraps under the label): the row draws inert with it. */
	blocked?: string;
	/** Runs when the row is chosen, handed the menu's trigger to return focus to. */
	onOpen: (from: HTMLElement | null) => void;
}

export function MenuBase({
	label,
	title,
	items,
	opens,
	painted,
	tabIndex,
}: {
	/** The trigger's accessible name and the menu's (a short phrase). */
	label: string;
	/** The touch sheet's title: the row's name. */
	title: string;
	/** The acts that run and the links that go; destructive ones stand last under a hairline. */
	items: readonly MenuEntry[];
	/** The trigger painted inert while its data is not here. */
	painted?: boolean;
	/** A pick standing in the menu, its row leading the items. */
	opens?: MenuOpens;
	/** `-1` where the trigger's host holds the tab stop (a tree's row); absent, the trigger keeps its own. */
	tabIndex?: -1;
}) {
	const touch = useTouch();
	const container = use(PortalContainer);
	useQuietGuards();
	const acting = useAct<number>("toast");
	const pending = acting.pending !== undefined;
	const [open, setOpen] = useState(false);
	const [sheet] = useState(() => Dialog.createHandle<unknown>());
	const pickBlocked = opens !== undefined && isBlocked(opens);
	if (touch) {
		return (
			<>
				<Dialog.Trigger
					handle={sheet}
					render={
						<IconButtonBase
							icon="Ellipsis"
							label={label}
							painted={painted}
							pending={pending}
							tabIndex={tabIndex}
						/>
					}
				/>
				<SheetLayer
					handle={sheet}
					open={open}
					onOpen={() => setOpen(true)}
					onClose={() => setOpen(false)}
				>
					<SheetHead title={title} onClose={() => setOpen(false)} />
					<div
						role="menu"
						aria-label={label}
						onKeyDown={moveFocus}
						className={cn(menu({ lines: "sheet" }), POPUP)}
					>
						<Groups
							items={items}
							lead={
								opens ? (
									<button
										type="button"
										role="menuitem"
										aria-disabled={pickBlocked || undefined}
										onClick={() => {
											if (pickBlocked) return;
											const from = expandedTrigger();
											rememberOpener(from);
											setOpen(false);
											opens.onOpen(from);
										}}
										className={cn(rowOf(pickBlocked, false), BUTTON)}
									>
										<ItemLine item={opens} />
									</button>
								) : undefined
							}
							item={(item, at) =>
								"href" in item ? (
									<a
										key={at}
										href={item.href}
										role="menuitem"
										onClick={(event) => {
											rememberOpener(expandedTrigger());
											setOpen(false);
											follow(event);
										}}
										className={cn(rowOf(isBlocked(item), false), BUTTON)}
									>
										<ItemLine item={item} />
									</a>
								) : (
									<button
										key={at}
										type="button"
										role="menuitem"
										aria-disabled={isBlocked(item) || undefined}
										onClick={() => {
											if (isBlocked(item)) return;
											rememberOpener(expandedTrigger());
											setOpen(false);
											acting.attempt(at, item);
										}}
										className={cn(rowOf(isBlocked(item), false), BUTTON)}
									>
										<ItemLine item={item} />
									</button>
								)
							}
						/>
					</div>
				</SheetLayer>
			</>
		);
	}
	return (
		<Control.Root modal={false}>
			<Control.Trigger
				render={
					<IconButtonBase
						icon="Ellipsis"
						label={label}
						painted={painted}
						pending={pending}
						tabIndex={tabIndex}
					/>
				}
			/>
			<Control.Portal container={container}>
				<Control.Positioner
					className={POPOVER_POSITIONER}
					align="end"
					sideOffset={() => spacing("gap")}
				>
					<Control.Popup
						className={cn(
							POPOVER,
							menu({ lines: "popover" }),
							POPUP,
							LAYER_POPOVER,
						)}
					>
						<Groups
							items={items}
							lead={
								opens ? (
									<Control.Item
										label={opens.label}
										onClick={() => opens.onOpen(expandedTrigger())}
										disabled={pickBlocked}
										className={(state) => rowOf(pickBlocked, state.highlighted)}
									>
										<ItemLine item={opens} />
									</Control.Item>
								) : undefined
							}
							item={(item, at) =>
								"href" in item ? (
									<Control.LinkItem
										key={at}
										label={item.label}
										href={item.href}
										closeOnClick
										onClick={(event) => {
											rememberOpener(expandedTrigger());
											follow(event);
										}}
										className={(state) =>
											rowOf(isBlocked(item), state.highlighted)
										}
									>
										<ItemLine item={item} />
									</Control.LinkItem>
								) : (
									<Control.Item
										key={at}
										label={item.label}
										onClick={() => {
											rememberOpener(expandedTrigger());
											acting.attempt(at, item);
										}}
										disabled={isBlocked(item)}
										className={(state) =>
											rowOf(isBlocked(item), state.highlighted)
										}
									>
										<ItemLine item={item} />
									</Control.Item>
								)
							}
						/>
					</Control.Popup>
				</Control.Positioner>
			</Control.Portal>
		</Control.Root>
	);
}
