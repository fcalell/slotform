import {
	type CSSProperties,
	type ReactNode,
	useEffect,
	useEffectEvent,
	useRef,
	useState,
} from "react";
import { useHeld } from "../../lib/act.ts";
import { type Leading, leadingOf } from "../icon/index.tsx";
import { Slot } from "../row/index.tsx";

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
	const [now, hold] = useHeld(value);
	const [moving, setMoving] = useState<number>();
	const line = useRef<HTMLInputElement>(null);
	const at = moving ?? now;
	const letGo = useEffectEvent((next: number) => {
		setMoving(undefined);
		if (next !== now) hold(next, () => onChange(next));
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

/** Things with one value each, one under the other, so that their names and sliders line up. */
export function SliderRows({ children }: { children: ReactNode }) {
	return (
		<div className="grid grid-cols-[auto_minmax(0,max-content)_minmax(0,1fr)_auto] gap-x-3">
			{children}
		</div>
	);
}

/** A thing in `SliderRows` that has something else at its end, such as a switch or a word. */
export function EndRow({
	icon,
	title,
	children,
}: {
	icon: Leading;
	title: string;
	children: ReactNode;
}) {
	return (
		<div className="col-span-full grid min-h-10 grid-cols-subgrid items-center text-body">
			<Slot>{leadingOf(icon)}</Slot>
			<span className="truncate text-ink">{title}</span>
			<span className="col-span-2 flex items-center gap-3 justify-self-end text-ink-2 text-small">
				{children}
			</span>
		</div>
	);
}

/** A thing in `SliderRows`: its name, its slider, and its value in words. */
export function SliderRow({
	icon,
	title,
	words,
	value,
	onChange,
	...range
}: {
	icon: Leading;
	title: string;
	/** The value in a few words, also while the handle moves. */
	words: (value: number) => string;
	value: number;
	min?: number;
	max?: number;
	step?: number;
	onChange: (value: number) => unknown;
}) {
	const [moving, setMoving] = useState<number>();
	return (
		<div className="col-span-full grid min-h-10 grid-cols-subgrid items-center text-body">
			<Slot>{leadingOf(icon)}</Slot>
			<span className="truncate text-ink">{title}</span>
			<div className="flex">
				<Slider
					{...range}
					label={title}
					value={value}
					onMove={setMoving}
					onChange={async (next) => {
						try {
							await onChange(next);
						} finally {
							setMoving(undefined);
						}
					}}
				/>
			</div>
			<span className="relative top-px w-12 shrink-0 text-right text-ink-2 text-small tabular-nums">
				{words(moving ?? value)}
			</span>
		</div>
	);
}
