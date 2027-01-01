import type { IconName, Keyed, LinkAct } from "@slotform/ui-core/descriptors";
import { useActs } from "@slotform/ui-core/react/acts";
import {
	Menu as Control,
	MenuItem as Item,
	MenuContent,
	MenuTrigger,
} from "@ui-sdk/react/menu";

import { type Act, useAct } from "../../lib/act.ts";
import type { Intent } from "../../lib/links.ts";
import { Follow } from "../../lib/navigate.ts";
import { Parent, usePanel } from "../../lib/portal.ts";
import { Icon } from "../icon/index.tsx";
import { Slot } from "../row/body.tsx";

/** One thing that a menu offers. */
export type MenuItem = Keyed<Act | (LinkAct & Intent)> & {
	icon: IconName;
	/** What it does, in one sentence under its label. */
	line?: string;
};

export interface MenuProps {
	/** What the menu is for. */
	label: string;
	items: readonly MenuItem[];
	opens?: "up" | "down";
	/** It stands at the end of a bar, in line with the edge of the content. */
	edge?: boolean;
}

const ITEM =
	"flex w-full gap-3 rounded-xl px-3 py-2 text-left outline-none transition-colors data-highlighted:bg-surface data-disabled:pointer-events-none data-disabled:opacity-35";

function Inside({ item: { icon, label, line, blocked } }: { item: MenuItem }) {
	const under = blocked ?? line;
	return (
		<>
			<Slot>
				<Icon name={icon} />
			</Slot>
			<span className="min-w-0 flex-1">
				<span className="block text-body text-ink">{label}</span>
				{under && (
					<span className="block text-pretty text-ink-2 text-small">
						{under}
					</span>
				)}
			</span>
		</>
	);
}

/** The acts that a place needs seldom, behind one button. */
export function Menu({ label, items, opens = "down", edge }: MenuProps) {
	const { trigger, container, ref, panel } = usePanel();
	const acting = useAct<string>("toast");
	useActs(
		acting,
		new Map(
			items.flatMap((item) =>
				"href" in item ? [] : [[item.key, item] as const],
			),
		),
	);
	return (
		<span className={edge ? "-mr-3 @min-[900px]/app:-mr-2" : ""}>
			<Control modal={false} container={container}>
				<MenuTrigger
					ref={trigger}
					aria-label={label}
					title={label}
					className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-ink-2 transition hover:bg-surface hover:text-ink aria-expanded:bg-surface aria-expanded:text-ink @min-[900px]/app:size-9"
				>
					<Icon name="Ellipsis" />
				</MenuTrigger>
				<MenuContent
					ref={ref}
					side={opens === "up" ? "top" : "bottom"}
					align="end"
					sideOffset={4}
					collisionPadding={8}
					aria-label={label}
					className="enter z-40 max-h-(--available-height) w-72 overflow-y-auto rounded-2xl bg-page p-1.5 shadow-(--overlay) outline-none"
				>
					<Parent value={panel}>
						{items.map((item) => {
							const content = <Inside item={item} />;
							const link = "href" in item && item.blocked === undefined;
							return (
								<Item
									key={item.key}
									value={item.key}
									label={item.label}
									disabled={item.blocked !== undefined}
									render={
										link ? (
											(props) => (
												<Follow onFollow={item.onFollow}>
													<a {...props} href={item.href}>
														{content}
													</a>
												</Follow>
											)
										) : (
											<button type="button">{content}</button>
										)
									}
									onSelect={
										link
											? undefined
											: () => {
													acting.press(item.key);
												}
									}
									className={ITEM}
								/>
							);
						})}
					</Parent>
				</MenuContent>
			</Control>
		</span>
	);
}
