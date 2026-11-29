import { Menu } from "@base-ui/react/menu";
import { cn } from "@slotform/ui-core/cn";
import type { TableColumn } from "@slotform/ui-core/descriptors";
import {
	type ColumnChoice,
	columnShown,
	columnsChanged,
} from "@slotform/ui-core/list-state";
import { useWords } from "@slotform/ui-core/react/words";
import { menu, menuGroup, menuLabel } from "@slotform/ui-core/roster/menu";
import { OPTION_ROW } from "@slotform/ui-core/roster/picker";
import { row } from "@slotform/ui-core/roster/row";
import { LAYER_POPOVER, POPOVER, text } from "@slotform/ui-core/roster/shared";
import { use } from "react";
import { IconButtonBase } from "../../atoms/button/glyph.tsx";
import { Icon } from "../../atoms/icon/index.tsx";
import { useQuietGuards } from "../../lib/guards.ts";
import { spacing } from "../../lib/measure.ts";
import { PortalContainer } from "../../lib/portal.ts";

const POPUP = "flex flex-col max-h-(--available-height) overflow-y-auto";
const POSITIONER = "z-(--layer-popover)";
const GROUP = "flex flex-col";
const ITEM = "flex items-center focus-visible:-outline-offset-2";
const PRESS = "active:bg-wash-press";
const LABEL = "min-w-0 grow truncate";
const MARK = "flex shrink-0 text-ink-body";
const DISABLED = "text-ink-disabled";

/** The menu that shows and hides a table's columns: a check row per column after the leading one (the row's name, always shown), the list staying open as the viewer ticks, and, after a rule, a Reset row that returns the columns to what the table declares, off while they stand so. */
export function ColumnsMenu(props: {
	columns: readonly TableColumn[];
	choice: ColumnChoice;
	onToggle: (key: string, on: boolean) => void;
	onReset: () => void;
}) {
	const words = useWords();
	const changed = columnsChanged(props.columns, props.choice);
	const container = use(PortalContainer);
	useQuietGuards();
	return (
		<Menu.Root modal={false}>
			<Menu.Trigger
				render={<IconButtonBase icon="Columns3" label={words.columns} />}
			/>
			<Menu.Portal container={container}>
				<Menu.Positioner
					className={POSITIONER}
					align="end"
					sideOffset={() => spacing("gap")}
				>
					<Menu.Popup
						aria-label={words.columns}
						className={cn(
							POPOVER,
							menu({ lines: "popover" }),
							POPUP,
							LAYER_POPOVER,
						)}
					>
						<div className={cn(menuGroup({ place: "first" }), GROUP)}>
							{props.columns.slice(1).map((column, place) => (
								<Menu.CheckboxItem
									key={column.key}
									label={column.label}
									checked={columnShown(column, place + 1, props.choice)}
									onCheckedChange={(on) => props.onToggle(column.key, on)}
									className={(state) =>
										cn(
											row({
												state: state.highlighted ? "highlighted" : "rest",
											}),
											OPTION_ROW,
											ITEM,
											PRESS,
										)
									}
								>
									<span
										className={cn(
											text({ role: "body" }),
											menuLabel({ kind: "act" }),
											LABEL,
										)}
									>
										{column.label}
									</span>
									<Menu.CheckboxItemIndicator className={MARK}>
										<Icon name="Check" />
									</Menu.CheckboxItemIndicator>
								</Menu.CheckboxItem>
							))}
						</div>
						<div className={cn(menuGroup({ place: "after" }), GROUP)}>
							<Menu.Item
								label={words.reset}
								disabled={!changed}
								onClick={props.onReset}
								className={(state) =>
									cn(
										row({ state: state.highlighted ? "highlighted" : "rest" }),
										OPTION_ROW,
										ITEM,
										PRESS,
									)
								}
							>
								<span
									className={cn(
										text({ role: "body" }),
										menuLabel({ kind: "act" }),
										LABEL,
										!changed && DISABLED,
									)}
								>
									{words.reset}
								</span>
							</Menu.Item>
						</div>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	);
}
