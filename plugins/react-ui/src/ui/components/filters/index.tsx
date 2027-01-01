import { Popover, PopoverContent, PopoverTrigger } from "@ui-sdk/react/popover";
import { use, useState } from "react";
import { UiLocale } from "../../lib/locale.ts";
import { Parent, usePanel } from "../../lib/portal.ts";
import { Actions, Button } from "../button/index.tsx";
import { iconButton } from "../button/press.tsx";
import { PickOne } from "../pick/index.tsx";
import { Form, Setting } from "../setting/index.tsx";

/** One way to filter a list. */
export interface Filter {
	label: string;
	options: readonly string[];
	value: string;
	onChange: (value: string) => unknown;
}

/** The filters of a list, behind one button. It stands in the bar of a pane or after its search. */
export function Filters({
	choices,
	used,
	found,
	onClear,
}: {
	choices: readonly Filter[];
	/** How many filters are in use. */
	used: number;
	/** What the button at the end says, such as "Show 12". */
	found: string;
	onClear: () => void;
}) {
	const { labels } = use(UiLocale);
	const [bar, setBar] = useState<HTMLElement | null>(null);
	const open = bar !== null;
	const { trigger, ref, container, panel } = usePanel();
	const setOpen = (next: boolean) => {
		const row = trigger.current?.parentElement?.offsetParent;
		setBar(next && row instanceof HTMLElement ? row : null);
	};
	const label = used > 0 ? labels.filtersUsed(used) : labels.filters;
	return (
		<Popover open={open} onOpenChange={setOpen} container={container}>
			<span className="relative inline-flex">
				<PopoverTrigger
					ref={trigger}
					aria-label={label}
					title={label}
					{...iconButton("SlidersHorizontal", "pane", open || used > 0)}
				/>
				{used > 0 && (
					<span className="pointer-events-none absolute top-2.5 right-2.5 size-2 rounded-full bg-act outline-2 outline-surface @min-[900px]/app:top-1.5 @min-[900px]/app:right-1.5" />
				)}
			</span>
			<PopoverContent
				ref={ref}
				anchor={bar}
				align="end"
				sideOffset={0}
				aria-label={labels.filters}
				className="enter z-20 grid max-h-(--available-height) w-(--anchor-width) max-w-104 gap-4 overflow-y-auto rounded-2xl bg-page p-4 shadow-(--overlay)"
			>
				<Parent value={panel}>
					<Form>
						{choices.map((choice) => (
							<Setting key={choice.label} label={choice.label}>
								<PickOne {...choice} />
							</Setting>
						))}
					</Form>
					<Actions>
						<Button
							label={labels.clear}
							blocked={used === 0 ? labels.noFilters : undefined}
							onAct={onClear}
						/>
						<Button label={found} primary onAct={() => setOpen(false)} />
					</Actions>
				</Parent>
			</PopoverContent>
		</Popover>
	);
}
