import { Checkbox as SdkCheckbox } from "@ui-sdk/react/checkbox";
import { useHeld } from "../../lib/act.ts";
import { ROW } from "../row/body.tsx";
import { Tick } from "../row/index.tsx";

/** A check box alone, such as at the start of a table's row. */
export function Checkbox({
	label,
	on,
	some,
	disabled,
	onChange,
}: {
	label: string;
	on: boolean;
	/** Some of what it stands for is chosen, and not all. */
	some?: boolean;
	disabled?: boolean;
	/** `range` is true when Shift was held. The box stands as pressed while a promise that it returns is open, and goes back if it fails. */
	onChange: (on: boolean, range: boolean) => unknown;
}) {
	const [now, hold] = useHeld(on);
	return (
		<SdkCheckbox
			aria-label={label}
			checked={some ? "indeterminate" : now}
			disabled={disabled}
			onCheckedChange={(next, { reason, event }) => {
				if (reason !== "press" || typeof next !== "boolean") return;
				const checked = some ? !now : next;
				const range = event instanceof MouseEvent && event.shiftKey;
				hold(checked, () => onChange(checked, range));
			}}
			onMouseDown={(event) => {
				if (event.shiftKey) event.preventDefault();
			}}
			className="reach relative -m-3 inline-flex size-10.5 items-center justify-center rounded-xl align-middle -outline-offset-2 disabled:opacity-35"
		>
			<Tick on={now} some={some} />
		</SdkCheckbox>
	);
}

/** A check box with its words, as a row. */
export function CheckboxRow({
	title,
	line,
	on,
	disabled,
	onChange,
}: {
	title: string;
	line?: string;
	on: boolean;
	disabled?: boolean;
	/** The box stands as pressed while a promise that it returns is open, and goes back if it fails. */
	onChange: (on: boolean) => unknown;
}) {
	const [now, hold] = useHeld(on);
	return (
		<SdkCheckbox
			checked={now}
			disabled={disabled}
			onCheckedChange={(next, { reason }) => {
				if (reason === "press" && typeof next === "boolean")
					hold(next, () => onChange(next));
			}}
			className={`${ROW} relative hover:bg-surface disabled:pointer-events-none disabled:opacity-35`}
		>
			<span className="flex h-6 items-center">
				<Tick on={now} />
			</span>
			<span className="min-w-0 flex-1">
				<span className="block text-ink">{title}</span>
				{line && (
					<span className="block text-pretty text-ink-2 text-small">
						{line}
					</span>
				)}
			</span>
		</SdkCheckbox>
	);
}
