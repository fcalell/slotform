import { Menu as Control } from "@base-ui/react/menu";
import type { IconName, Keyed, LinkAct } from "@slotform/ui-core/descriptors";
import { useActs } from "@slotform/ui-core/react/acts";
import { use, useEffect, useRef, useState } from "react";
import { type Act, useAct } from "../../lib/act.ts";
import { follow } from "../../lib/navigate.ts";
import { PortalContainer } from "../../lib/portal.ts";
import { Icon } from "../icon/index.tsx";

/** One thing that a menu offers. */
export type MenuItem = Keyed<Act | LinkAct> & {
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
			<span className="relative top-px flex h-6 w-4.5 shrink-0 items-center justify-center text-ink-2">
				<Icon name={icon} />
			</span>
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
	const container = use(PortalContainer);
	const [open, setOpen] = useState(false);
	const trigger = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		if (!open || !trigger.current) return;
		const observer = new ResizeObserver(([entry]) => {
			if (entry?.target.getClientRects().length === 0) setOpen(false);
		});
		observer.observe(trigger.current);
		return () => observer.disconnect();
	}, [open]);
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
			<Control.Root modal={false} open={open} onOpenChange={setOpen}>
				<Control.Trigger
					ref={trigger}
					aria-label={label}
					title={label}
					className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-ink-2 transition hover:bg-surface hover:text-ink data-popup-open:bg-surface data-popup-open:text-ink @min-[900px]/app:size-9"
				>
					<Icon name="Ellipsis" />
				</Control.Trigger>
				<Control.Portal container={container}>
					<Control.Positioner
						side={opens === "up" ? "top" : "bottom"}
						align="end"
						sideOffset={4}
						collisionPadding={8}
						className="z-40"
					>
						<Control.Popup
							aria-label={label}
							className="enter w-72 rounded-2xl bg-page p-1.5 shadow-(--overlay) outline-none"
						>
							{items.map((item) =>
								"href" in item ? (
									<Control.LinkItem
										key={item.key}
										label={item.label}
										href={item.href}
										closeOnClick
										onClick={follow}
										className={ITEM}
									>
										<Inside item={item} />
									</Control.LinkItem>
								) : (
									<Control.Item
										key={item.key}
										label={item.label}
										disabled={item.blocked !== undefined}
										onClick={() => acting.press(item.key)}
										className={ITEM}
									>
										<Inside item={item} />
									</Control.Item>
								),
							)}
						</Control.Popup>
					</Control.Positioner>
				</Control.Portal>
			</Control.Root>
		</span>
	);
}
