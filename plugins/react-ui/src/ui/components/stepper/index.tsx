import { maxOnGrid, stepValue } from "@ui-sdk/core/number";
import { use } from "react";
import { useHeld } from "../../lib/act.ts";
import { UiLocale } from "../../lib/locale.ts";
import { EndButton } from "../button/end.tsx";

/** A number with a button on each side that changes it by one step. */
export function Stepper({
	label,
	value,
	min,
	max,
	step,
	unit,
	large,
	onChange,
}: {
	/** What it changes, in the middle of a sentence, such as "the target temperature". */
	label: string;
	value: number;
	min: number;
	/** The upper bound. Raise stops at the last full step from min. */
	max: number;
	/** The spacing between values starting at min. An off-grid value moves to the next grid point in the chosen direction. */
	step: number;
	unit: string;
	/** It is what the page is about. */
	large?: boolean;
	onChange: (value: number) => unknown;
}) {
	const { labels } = use(UiLocale);
	const [now, hold] = useHeld(value);
	const range = { min, max, step };
	const look = large
		? "size-12 bg-surface hover:bg-pressed"
		: "size-11 hover:bg-pressed @min-[900px]/app:size-9";
	const move = (direction: -1 | 1) => {
		const next = stepValue(now, direction, range);
		hold(next, () => onChange(next));
	};
	return (
		<fieldset
			aria-label={label}
			className={`flex items-center ${large ? "justify-between" : ""}`}
		>
			<EndButton
				icon="Minus"
				label={labels.lower(label)}
				ended={now <= min}
				onPress={() => move(-1)}
				className={look}
			/>
			<output
				className={`text-center text-ink tabular-nums ${large ? "font-semibold text-title" : "w-11 text-body"}`}
			>
				{now}
				{unit}
			</output>
			<EndButton
				icon="Plus"
				label={labels.raise(label)}
				ended={now >= maxOnGrid(range)}
				onPress={() => move(1)}
				className={look}
			/>
		</fieldset>
	);
}

/** How far the person is in a task of a few pages. */
export function StepCount({
	what,
	at,
	of,
}: {
	what?: string;
	/** From 1. */
	at: number;
	of: number;
}) {
	const { labels } = use(UiLocale);
	return (
		<div className="grid gap-2">
			<div aria-hidden className="flex gap-1.5">
				{Array.from({ length: of }, (_, index) => (
					<span
						key={index}
						className={`h-1.5 flex-1 rounded-full ${index < at ? "bg-ink" : "bg-pressed"}`}
					/>
				))}
			</div>
			<p className="text-ink-2 text-small">{labels.step(at, of, what)}</p>
		</div>
	);
}
