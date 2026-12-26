import type { ReactNode } from "react";
import { useHeldDraft } from "../../lib/act.ts";
import { rove } from "../../lib/rove.ts";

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
	onChange: (value: Value) => unknown;
}) {
	const draft = useHeldDraft(value);
	return (
		<fieldset
			aria-label={label}
			onKeyDown={rove}
			className={`flex w-fit shrink-0 rounded-xl p-1 ${raised ? "bg-page shadow-(--overlay)" : "bg-surface"}`}
		>
			{options.map((option) => {
				const chosen = option.value === draft.value;
				return (
					<button
						key={option.value}
						type="button"
						aria-label={option.name}
						title={option.name}
						aria-pressed={chosen}
						onClick={() => {
							void draft.change(option.value, () => onChange(option.value));
						}}
						className={`reach relative flex h-9 min-w-10 ${raised ? "" : "@min-[900px]/app:h-7"} items-center justify-center whitespace-nowrap rounded-lg px-3 text-small transition-colors ${chosen ? `font-semibold text-ink ${raised ? "bg-surface" : "bg-page"}` : "text-ink-2 hover:text-ink"}`}
					>
						{option.label}
					</button>
				);
			})}
		</fieldset>
	);
}
