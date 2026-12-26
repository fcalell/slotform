import type { CSSProperties } from "react";
import { useHeldDraft } from "../../lib/act.ts";

/** A value on a line from 0 to `max`. It takes the width that is left beside its neighbours. */
export function Slider({
	label,
	value,
	max = 100,
	onChange,
}: {
	label: string;
	value: number;
	max?: number;
	onChange: (value: number) => unknown;
}) {
	const draft = useHeldDraft(value);
	const at = draft.value ?? 0;
	return (
		<input
			type="range"
			aria-label={label}
			min={0}
			max={max}
			value={at}
			onChange={(event) => {
				const next = event.target.valueAsNumber;
				void draft.change(next, () => onChange(next));
			}}
			style={{ ["--at" as keyof CSSProperties]: `${(at / max) * 100}%` }}
			className="slider min-w-0 flex-1"
		/>
	);
}
