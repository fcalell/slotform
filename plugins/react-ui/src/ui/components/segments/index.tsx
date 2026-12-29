import type { ReactNode } from "react";
import { useHeld } from "../../lib/act.ts";
import { Rove } from "../../lib/rove.ts";

/** One of a few choices that stand side by side. */
export interface Segment<Value extends string> {
	value: Value;
	label: ReactNode;
	/** What it is, where the label is an icon. */
	name?: string;
}

/** A few choices side by side, of which one is on. */
export function Segments<Value extends string>({
	label,
	options,
	value,
	raised,
	onChange,
}: {
	label: string;
	options: readonly Segment<Value>[];
	value: Value;
	/** It floats over a canvas. */
	raised?: boolean;
	/** The new choice shows while a promise that it returns is open, and goes back if it fails. */
	onChange: (value: Value) => unknown;
}) {
	const [now, hold] = useHeld(value);
	return (
		<fieldset
			aria-label={label}
			className={`flex w-fit shrink-0 rounded-xl p-1 ${raised ? "bg-page shadow-(--overlay)" : "bg-surface"}`}
		>
			<Rove.Root>
				{options.map((option) => {
					const chosen = option.value === now;
					return (
						<Rove.Item
							value={option.value}
							preferred={chosen}
							key={option.value}
							type="button"
							aria-label={option.name}
							title={option.name}
							aria-pressed={chosen}
							onClick={() => hold(option.value, () => onChange(option.value))}
							className={`reach relative flex h-9 min-w-10 ${raised ? "" : "@min-[900px]/app:h-7"} items-center justify-center whitespace-nowrap rounded-lg px-3 text-small transition-colors ${chosen ? `font-semibold text-ink ${raised ? "bg-surface" : "bg-page"}` : "text-ink-2 hover:text-ink"}`}
						>
							{option.label}
						</Rove.Item>
					);
				})}
			</Rove.Root>
		</fieldset>
	);
}
