import {
	type CSSProperties,
	useEffect,
	useEffectEvent,
	useRef,
	useState,
} from "react";
import { useHeldDraft } from "../../lib/act.ts";

/** A value on a line from `min` to `max`. It takes the width that is left beside its neighbours. */
export function Slider({
	label,
	value,
	min = 0,
	max = 100,
	step = 1,
	onMove,
	onChange,
}: {
	label: string;
	value: number;
	/** 0 unless it is given. */
	min?: number;
	max?: number;
	step?: number;
	/** Follows the handle while the person moves it. */
	onMove?: (value: number) => void;
	/** The value that the person chose, once they let go. */
	onChange: (value: number) => unknown;
}) {
	const draft = useHeldDraft(value);
	const [moving, setMoving] = useState<number>();
	const line = useRef<HTMLInputElement>(null);
	const at = moving ?? draft.value ?? min;
	const letGo = useEffectEvent((next: number) => {
		setMoving(undefined);
		if (next !== draft.value) void draft.change(next, () => onChange(next));
	});
	useEffect(() => {
		const input = line.current;
		if (!input) return;
		const settle = () => letGo(input.valueAsNumber);
		input.addEventListener("change", settle);
		return () => input.removeEventListener("change", settle);
	}, []);
	return (
		<input
			ref={line}
			type="range"
			aria-label={label}
			min={min}
			max={max}
			step={step}
			value={at}
			onChange={(event) => {
				const next = event.target.valueAsNumber;
				setMoving(next);
				onMove?.(next);
			}}
			style={{
				["--at" as keyof CSSProperties]: `${((at - min) / (max - min)) * 100}%`,
			}}
			className="slider min-w-0 flex-1"
		/>
	);
}
