import { Drawer } from "@base-ui/react/drawer";
import { Menu as Control } from "@base-ui/react/menu";
import { identified } from "@slotform/ui-core/acts";
import { cn } from "@slotform/ui-core/cn";
import type { Acting } from "@slotform/ui-core/react/acts";
import { type Attemptable, useActs } from "@slotform/ui-core/react/acts";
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
import { type ReactNode, use, useState } from "react";
import type { Act, MenuEntry } from "../../../lib/act.ts";
import { useAct } from "../../../lib/act.ts";
import { useQuietGuards } from "../../../lib/guards.ts";
import { spacing } from "../../../lib/measure.ts";
import { follow } from "../../../lib/navigate.ts";
import { PortalContainer } from "../../../lib/portal.ts";
import { IconButtonBase } from "../../atoms/button/glyph.tsx";
import { routeOf } from "../../atoms/button/link.tsx";
import { Icon } from "../../atoms/icon/index.tsx";
import { SheetHead } from "../sheet/head.tsx";
import { SheetLayer, useRaised } from "../sheet/layer.tsx";

const POPUP = "flex flex-col outline-none";
const GROUP = "flex flex-col";
const ITEM = "flex items-center focus-ring-inside";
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
	const placed = items.map((item) => ({
		item,
		key: item.key,
		href: routeOf(item),
	}));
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

function Groups(props: {
	items: readonly MenuEntry[];
	item: (item: MenuEntry, key: string, href: string | undefined) => ReactNode;
}) {
	return (
		<>
			{groupsOf(props.items).map((group, index) => (
				<div
					key={group.kind}
					className={cn(
						menuGroup({ place: index === 0 ? "first" : "after" }),
						GROUP,
					)}
				>
					{group.items.map(({ item, key, href }) =>
						props.item(item, key, href),
					)}
				</div>
			))}
		</>
	);
}

export function MenuBase({
	label,
	title,
	items,
	acting: holder,
	painted,
	tabIndex,
}: {
	/** The trigger's accessible name and the menu's (a short phrase). */
	label: string;
	/** The sheet's title where the viewport is narrow: the row's name. */
	title: string;
	/** The acts that run and the links that go; destructive ones stand last under a hairline. An item's `key` holds its pending work; where a holder owns the attempt (a bar's overflow), the holder registers the act under it. */
	items: readonly MenuEntry[];
	/** The trigger painted inert while its data is not here. */
	painted?: boolean;
	acting?: Acting<string>;
	/** `-1` where the trigger's host holds the tab stop (a tree's row); absent, the trigger keeps its own. */
	tabIndex?: -1;
}) {
	const raised = useRaised();
	const container = use(PortalContainer);
	useQuietGuards();
	const own = useAct<string>("toast");
	const acting = holder ?? own;
	const keyed = identified(`The menu "${label}"`, items);
	useActs(
		own,
		holder
			? new Map()
			: new Map(
					[...keyed].flatMap(([key, item]): [string, Attemptable][] =>
						"href" in item ? [] : [[key, item]],
					),
				),
	);
	const pending = acting.pending !== undefined && keyed.has(acting.pending);
	const disabled = acting.holds && !pending;
	const [open, setOpen] = useState(false);
	const [sheet] = useState(() => Drawer.createHandle<unknown>());
	if (raised) {
		return (
			<>
				<Drawer.Trigger
					handle={sheet}
					render={
						<IconButtonBase
							icon="Ellipsis"
							label={label}
							painted={painted}
							pending={pending}
							disabled={disabled}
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
					<SheetHead title={title} />
					<div data-nodrag="" className={cn(menu({ lines: "sheet" }), POPUP)}>
						<Groups
							items={items}
							item={(item, key, href) =>
								href !== undefined ? (
									<a
										key={key}
										href={href}
										onClick={(event) => {
											setOpen(false);
											follow(event);
										}}
										className={cn(rowOf(isBlocked(item), false), BUTTON)}
									>
										<ItemLine item={item} />
									</a>
								) : (
									<button
										key={key}
										type="button"
										aria-disabled={isBlocked(item) || undefined}
										onClick={() => {
											if ("href" in item || isBlocked(item)) return;
											setOpen(false);
											acting.press(key);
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
		<Control.Root modal={false} open={open} onOpenChange={setOpen}>
			<Control.Trigger
				render={
					<IconButtonBase
						icon="Ellipsis"
						label={label}
						painted={painted}
						pending={pending}
						disabled={disabled}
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
							item={(item, key, href) =>
								href !== undefined ? (
									<Control.LinkItem
										key={key}
										label={item.label}
										href={href}
										closeOnClick
										onClick={follow}
										className={(state) =>
											rowOf(isBlocked(item), state.highlighted)
										}
									>
										<ItemLine item={item} />
									</Control.LinkItem>
								) : (
									<Control.Item
										key={key}
										label={item.label}
										onClick={
											"href" in item ? undefined : () => acting.press(key)
										}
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
