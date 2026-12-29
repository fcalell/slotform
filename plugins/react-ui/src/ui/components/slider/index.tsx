import {
	createSliderController,
	Slider as Range,
	SliderControl,
	SliderIndicator,
	SliderThumb,
	SliderTrack,
} from "@ui-sdk/react/slider";
import {
	type ReactElement,
	type ReactNode,
	useLayoutEffect,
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
	min,
	max,
	step,
	onChange,
	children,
}: {
	label: string;
	value: number;
	/** 0 unless it is given. */
	min?: number;
	max?: number;
	step?: number;
	/** Saves a changed value once per gesture or keyboard adjustment. */
	onChange: (value: number) => unknown;
	/** Place the control beside a label drawn from the same live value. */
	children?: (slider: { value: number; control: ReactElement }) => ReactNode;
}) {
	const [now, hold] = useHeld(value);
	const [controller] = useState(createSliderController<number>);
	const [preview, setPreview] = useState<number>();
	const start = useRef(now);
	const settled = preview === undefined ? now : undefined;
	useLayoutEffect(() => {
		if (settled !== undefined && controller.getValue() !== settled)
			controller.setValue(settled);
	}, [controller, settled]);
	const control = (
		<Range<number>
			min={min}
			max={max}
			step={step}
			thumbAlignment="edge"
			controller={controller}
			defaultValue={now}
			onValueChange={(next, details) => {
				if (
					details.reason === "imperative" ||
					details.reason === "accessibility-adjust"
				)
					return;
				if (details.reason === "reset" || details.reason === "restore")
					return details.cancel();
				if (details.reason === "step-key" && preview === undefined)
					start.current = now;
				if (next === start.current && preview === undefined)
					return details.cancel();
				setPreview(next === start.current ? undefined : next);
			}}
			onValueCommit={(next, { event }) => {
				setPreview(undefined);
				if (event?.type === "pointercancel") controller.setValue(now);
				else if (next !== now) hold(next, () => onChange(next));
			}}
			className="w-full min-w-0 flex-1 has-focus-visible:outline-2 has-focus-visible:outline-stone has-focus-visible:outline-offset-2"
		>
			<SliderControl
				onPointerDownCapture={() => {
					start.current = now;
				}}
				className="flex h-11 cursor-pointer items-center"
			>
				<SliderTrack className="h-1.5 w-full rounded-full bg-pressed">
					<SliderIndicator className="rounded-l-full bg-ink" />
					<SliderThumb
						aria-label={label}
						className="grid size-5 place-items-center rounded-full bg-ink"
					>
						<span className="size-2.5 rounded-full bg-page" />
					</SliderThumb>
				</SliderTrack>
			</SliderControl>
		</Range>
	);
	return children ? children({ value: preview ?? now, control }) : control;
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
	return (
		<Slider {...range} label={title} value={value} onChange={onChange}>
			{({ value, control }) => (
				<div className="col-span-full grid min-h-10 grid-cols-subgrid items-center text-body">
					<Slot>{leadingOf(icon)}</Slot>
					<span className="truncate text-ink">{title}</span>
					{control}
					<span className="relative top-px w-12 shrink-0 text-right text-ink-2 text-small tabular-nums">
						{words(value)}
					</span>
				</div>
			)}
		</Slider>
	);
}
