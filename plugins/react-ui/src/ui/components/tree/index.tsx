import type { IconName } from "@slotform/ui-core/descriptors";
import { use, useMemo } from "react";
import { useHeld } from "../../lib/act.ts";
import { UiLocale } from "../../lib/locale.ts";
import { Follow } from "../../lib/navigate.ts";
import { Drop } from "../../lib/opener.tsx";
import { Choices, OptionList } from "../../lib/options.tsx";
import { useChoices } from "../../lib/saved.ts";
import { Avatar } from "../avatar/index.tsx";
import { Icon } from "../icon/index.tsx";

/** One line of a tree, and the lines inside it. */
export interface Branch {
	key: string;
	label: string;
	icon?: IconName;
	href: string;
	count?: number;
	children?: readonly Branch[];
}

/** What the tree below belongs to, with the others in a list. */
export function Switcher({
	label,
	names,
	now: given,
	onSwitch,
}: {
	/** What the list holds, for a screen reader. */
	label: string;
	names: readonly { name: string; line: string }[];
	/** The name of the one that is open. */
	now: string;
	/** The new name shows while a promise that it returns is open, and goes back if it fails. */
	onSwitch: (name: string) => unknown;
}) {
	const [now, hold] = useHeld(given);
	const rows = names.map(({ name, line }) => ({ id: name, title: name, line }));
	const chosen = [now];
	return (
		<Drop
			label={label}
			opens="switcher"
			button={() => ({
				className:
					"flex h-12 w-full items-center gap-3 rounded-xl px-1.5 text-left transition-colors hover:bg-page/60",
				children: (
					<>
						<span aria-hidden className="flex">
							<Avatar square name={now} />
						</span>
						<span className="min-w-0 flex-1 truncate font-semibold text-body text-ink">
							{now}
						</span>
						<span className="mr-1.5 text-ink-2">
							<Icon name="ChevronsUpDown" size="small" />
						</span>
					</>
				),
			})}
		>
			{(close) => (
				<Choices.Root
					initial={now}
					rows={rows}
					chosen={chosen}
					onPick={(name) => {
						hold(name, () => onSwitch(name));
						close();
					}}
				>
					<div className="max-h-80 min-h-0 overflow-y-auto p-1.5">
						<OptionList
							label={label}
							groups={[{ options: rows }]}
							chosen={chosen}
						/>
					</div>
				</Choices.Root>
			)}
		</Drop>
	);
}

function Level({
	branches,
	at,
	depth,
}: {
	branches: readonly Branch[];
	at: string;
	depth: number;
}) {
	const { labels } = use(UiLocale);
	const names = useMemo(
		() => branches.flatMap(({ href, children }) => (children ? [href] : [])),
		[branches],
	);
	const { chosen, choose } = useChoices("slotform:places:open", names);
	return (
		<ul className="grid gap-0.5">
			{branches.map(({ key, label, icon, href, count, children }) => {
				const open = chosen[href] ?? true;
				return (
					<li key={key}>
						<div
							className={`flex h-11 items-center rounded-xl pr-3 text-body transition @min-[900px]/app:h-9 @min-[900px]/app:text-[0.875rem] ${at === key ? "bg-page text-ink" : "text-ink-2 hover:bg-page/60 hover:text-ink"}`}
							style={{
								paddingLeft: `${0.75 + (depth && 0.75 + depth * 1.125)}rem`,
							}}
						>
							<Follow>
								<a
									href={href}
									aria-current={at === key ? "page" : undefined}
									className="flex h-full min-w-0 flex-1 items-center gap-3 text-left font-medium"
								>
									{icon && <Icon name={icon} />}
									<span className="min-w-0 flex-1 truncate">{label}</span>
									{count !== undefined && (
										<span className="text-ink-3 text-small tabular-nums">
											{count}
										</span>
									)}
								</a>
							</Follow>
							{children && (
								<button
									type="button"
									aria-label={
										open ? labels.closeItem(label) : labels.openItem(label)
									}
									aria-expanded={open}
									onClick={() => choose(href, !open)}
									className="reach relative -mr-1.5 flex size-7 shrink-0 items-center justify-center rounded-lg"
								>
									<span
										className={`transition-transform ${open ? "rotate-90" : ""}`}
									>
										<Icon name="ChevronRight" size="small" line="strong" />
									</span>
								</button>
							)}
						</div>
						{children && open && (
							<div className="mt-0.5">
								<Level branches={children} at={at} depth={depth + 1} />
							</div>
						)}
					</li>
				);
			})}
		</ul>
	);
}

/** Places inside places. What the person closed stays closed on this device. */
export function Tree({
	branches,
	at,
}: {
	branches: readonly Branch[];
	/** The key of the one that is on screen. */
	at: string;
}) {
	return <Level branches={branches} at={at} depth={0} />;
}
