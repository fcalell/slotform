import { usePopover } from "../../lib/popover.ts";
import { Actions, Button, IconButton } from "../button/index.tsx";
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
	const { open, setOpen, box } = usePopover();
	return (
		<span ref={box}>
			<span className="relative inline-flex">
				<IconButton
					icon="SlidersHorizontal"
					label={used > 0 ? `Filters, ${used} in use` : "Filters"}
					open={open || used > 0}
					onAct={() => setOpen(!open)}
				/>
				{used > 0 && (
					<span className="pointer-events-none absolute top-2.5 right-2.5 size-2 rounded-full bg-act outline-2 outline-surface @min-[900px]/app:top-1.5 @min-[900px]/app:right-1.5" />
				)}
			</span>
			{open && (
				<div
					role="dialog"
					aria-label="Filters"
					className="enter absolute top-full right-0 z-20 grid w-full max-w-104 gap-4 rounded-2xl bg-page p-4 shadow-(--overlay)"
				>
					<Form>
						{choices.map((choice) => (
							<Setting key={choice.label} label={choice.label}>
								<PickOne {...choice} />
							</Setting>
						))}
					</Form>
					<Actions>
						<Button
							label="Clear"
							blocked={used === 0 ? "No filter is in use." : undefined}
							onAct={onClear}
						/>
						<Button label={found} primary onAct={() => setOpen(false)} />
					</Actions>
				</div>
			)}
		</span>
	);
}
