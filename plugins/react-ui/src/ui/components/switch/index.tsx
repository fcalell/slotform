import { useHeld } from "../../lib/act.ts";
import { type Leading, leadingOf } from "../icon/index.tsx";

function Track({ on }: { on: boolean }) {
	return (
		<span
			className={`flex h-5.5 w-9.5 shrink-0 rounded-full p-0.5 transition-colors ${on ? "bg-act" : "bg-ink-3"}`}
		>
			<span
				className={`size-4.5 rounded-full bg-page transition-transform ${on ? "translate-x-4" : ""}`}
			/>
		</span>
	);
}

export interface SwitchProps {
	label: string;
	on: boolean;
	/** The switch stands as pressed while a promise that it returns is open, and goes back if it fails. */
	onChange: (on: boolean) => unknown;
}

function useSwitch({ on, onChange }: Pick<SwitchProps, "on" | "onChange">) {
	const [now, hold] = useHeld(on);
	return { now, press: () => hold(!now, () => onChange(!now)) };
}

/** On or off, at the end of a row or beside a label. */
export function Switch({ label, on, onChange }: SwitchProps) {
	const { now, press } = useSwitch({ on, onChange });
	return (
		<button
			type="button"
			role="switch"
			aria-label={label}
			aria-checked={now}
			onClick={press}
			className="reach relative -m-2.5 rounded-xl p-2.5"
		>
			<Track on={now} />
		</button>
	);
}

/** A row that is a switch as a whole. With `onOpen` the row opens something, and only the switch at its end switches. */
export function SwitchRow({
	icon,
	title,
	line,
	on,
	onChange,
	onOpen,
}: Omit<SwitchProps, "label"> & {
	icon: Leading;
	title: string;
	line?: string;
	/** What a press on the row does, beside the switch. */
	onOpen?: () => void;
}) {
	const { now, press } = useSwitch({ on, onChange });
	const at = line ? "items-start py-2.5 @min-[900px]/app:py-2" : "items-center";
	const look =
		"-mx-3 flex min-h-11 rounded-xl text-body text-ink transition-colors hover:bg-surface @min-[900px]/app:min-h-10";
	const said = (
		<>
			<span className="relative top-px flex h-6 w-4.5 shrink-0 items-center justify-center text-ink-2">
				{leadingOf(icon)}
			</span>
			<span className="min-w-0 flex-1">
				<span className="block truncate">{title}</span>
				{line && (
					<span className="block text-pretty text-ink-2 text-small">
						{line}
					</span>
				)}
			</span>
		</>
	);
	if (onOpen)
		return (
			<div className={look}>
				<button
					type="button"
					onClick={onOpen}
					className={`flex min-w-0 flex-1 gap-3 pl-3 text-left ${at}`}
				>
					{said}
				</button>
				<span className={`flex pr-3 pl-3 ${at}`}>
					<Switch label={title} on={on} onChange={onChange} />
				</span>
			</div>
		);
	return (
		<button
			type="button"
			role="switch"
			aria-checked={now}
			onClick={press}
			className={`w-[calc(100%+1.5rem)] gap-3 px-3 text-left ${look} ${at}`}
		>
			{said}
			<Track on={now} />
		</button>
	);
}
