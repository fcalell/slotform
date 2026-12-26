import { useHeldDraft } from "../../lib/act.ts";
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
	max: number;
	step: number;
	unit: string;
	/** It is what the page is about. */
	large?: boolean;
	onChange: (value: number) => unknown;
}) {
	const draft = useHeldDraft(value);
	const now = draft.value ?? value;
	const look = large
		? "size-12 bg-surface hover:bg-pressed"
		: "size-11 hover:bg-pressed @min-[900px]/app:size-9";
	const move = (to: number) => {
		void draft.change(to, () => onChange(to));
	};
	return (
		<fieldset
			aria-label={label}
			className={`flex items-center ${large ? "justify-between" : ""}`}
		>
			<EndButton
				icon="Minus"
				label={`Lower ${label}`}
				ended={now <= min}
				onPress={() => move(now - step)}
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
				label={`Raise ${label}`}
				ended={now >= max}
				onPress={() => move(now + step)}
				className={look}
			/>
		</fieldset>
	);
}

/** How far the person is in a task of a few pages. */
export function StepCount({
	what = "Step",
	at,
	of,
}: {
	what?: string;
	/** From 1. */
	at: number;
	of: number;
}) {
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
			<p className="text-ink-2 text-small">
				{what} {at} of {of}
			</p>
		</div>
	);
}
