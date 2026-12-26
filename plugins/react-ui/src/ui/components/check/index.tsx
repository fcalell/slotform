import { useHeld } from "../../lib/act.ts";
import { Tick } from "../row/index.tsx";

/** A check box alone, such as at the start of a table's row. */
export function TickBox({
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
		<label
			onMouseDown={(event) => {
				if (event.shiftKey) event.preventDefault();
			}}
			className="reach relative -m-3 inline-flex size-10.5 items-center justify-center rounded-xl align-middle has-disabled:opacity-35 has-focus-visible:outline-2 has-focus-visible:outline-stone"
		>
			<input
				ref={(box) => {
					if (box) box.indeterminate = some ?? false;
				}}
				type="checkbox"
				aria-label={label}
				checked={now}
				disabled={disabled}
				onChange={({ target: { checked }, nativeEvent }) => {
					const range =
						nativeEvent instanceof MouseEvent && nativeEvent.shiftKey;
					hold(checked, () => onChange(checked, range));
				}}
				className="sr-only"
			/>
			<Tick on={now} some={some} />
		</label>
	);
}

/** A check box with its words, as a row. */
export function CheckRow({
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
		<label className="relative -mx-3 flex min-h-11 items-start gap-3 rounded-xl px-3 py-2.5 text-left text-body transition-colors hover:bg-surface has-disabled:pointer-events-none has-disabled:opacity-35 has-focus-visible:outline-2 has-focus-visible:outline-stone @min-[900px]/app:min-h-10 @min-[900px]/app:py-2">
			<input
				type="checkbox"
				checked={now}
				disabled={disabled}
				onChange={() => hold(!now, () => onChange(!now))}
				className="sr-only"
			/>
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
		</label>
	);
}
