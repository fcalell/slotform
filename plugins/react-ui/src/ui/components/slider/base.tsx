import { Slider as Base } from "@base-ui/react/slider";
import { cn } from "@slotform/ui-core/cn";
import type { Draft } from "@slotform/ui-core/react/acts";
import { ANSWER } from "@slotform/ui-core/roster/shared";
import {
	SLIDER,
	SLIDER_FILL,
	SLIDER_HEAD,
	SLIDER_LABEL,
	SLIDER_REST,
	SLIDER_THUMB,
	SLIDER_TRACK,
	SLIDER_VALUE,
} from "@slotform/ui-core/roster/slider";
import { PAINT_CONTROL_HIDDEN } from "../../lib/paint.tsx";
import type { VarStyle } from "../../lib/style.ts";
import type { SliderProps } from "./index.tsx";

const BOX = "flex flex-col justify-center";
const HEAD = "flex items-center justify-between";
const LABEL = "truncate data-disabled:text-ink-disabled";
const VALUE = "shrink-0 truncate data-disabled:text-ink-disabled";
const TRACK =
	"group relative flex items-center px-[calc(var(--spacing-icon-meta)/2)] before:absolute before:inset-x-0 before:top-1/2 before:h-target before:-translate-y-1/2 before:content-['']";
const FILL =
	"grow -ms-[calc(var(--spacing-icon-meta)/2)] me-icon-meta group-hover:bg-toggle-on-hover group-active:bg-toggle-on-hover group-data-disabled:bg-ink-disabled";
const THUMB =
	"group/thumb [inset-inline-start:calc((100%-var(--spacing-icon-meta))*var(--share)+var(--spacing-icon-meta)/2)]! flex size-target items-center justify-center";
const KNOB =
	"relative shrink-0 overflow-hidden in-data-[modality=keyboard]:group-has-focus-visible/thumb:outline-2 group-has-focus-visible/thumb:outline-offset-2 group-has-focus-visible/thumb:outline-ring group-data-disabled/thumb:border-edge group-data-disabled/thumb:bg-fill-disabled";
const WASH = `absolute inset-0 ${ANSWER} not-in-data-disabled:group-hover:bg-wash-hover not-in-data-disabled:group-active:bg-wash-press`;
const REST =
	"grow -me-[calc(var(--spacing-icon-meta)/2)] group-data-disabled:bg-edge";

/** The label, value and track every Slider renders, on the `draft` its host holds: a field hosts the draft of its slider and draws a rejection in its own line. */
export function SliderBase({
	label,
	draft,
	onChange,
	onCommit,
	min,
	max,
	step,
	unit,
	bare,
	said,
}: Omit<SliderProps, "value"> & {
	draft: Draft<number>;
	/** The track alone, its name only the thumb's: a slider in a bar (the player dock's seek and volume) that draws no head over its track. */
	bare?: boolean;
	/** The thumb's value as words (`3:07`), where the number's own is not what a viewer reads. */
	said?: (value: number) => string;
}) {
	const ended = draft.ended;
	const painted = draft.painted && !ended;
	const at = draft.painted ? min : draft.value;
	const track: VarStyle = {
		"--share":
			max > min ? Math.min(1, Math.max(0, (at - min) / (max - min))) : 0,
	};
	return (
		<Base.Root
			value={at}
			onValueChange={(next) => {
				draft.change(next);
				if (!ended) onChange(next);
			}}
			onValueCommitted={(next) => {
				if (onCommit) draft.change(next, () => onCommit(next));
			}}
			min={min}
			max={max}
			step={step}
			format={unit ? { style: "unit", unit } : undefined}
			thumbAlignment="center"
			className={cn(SLIDER, BOX)}
			render={(root, state) => (
				<div
					{...root}
					aria-disabled={state.disabled || ended || undefined}
					inert={painted || undefined}
				/>
			)}
		>
			{bare ? null : (
				<div className={cn(SLIDER_HEAD, HEAD)}>
					<Base.Label className={cn(SLIDER_LABEL, LABEL)}>{label}</Base.Label>
					<Base.Value
						className={cn(SLIDER_VALUE, VALUE, draft.painted && "invisible")}
					/>
				</div>
			)}
			<Base.Control
				className={cn(SLIDER_TRACK, TRACK, painted && PAINT_CONTROL_HIDDEN)}
				style={track}
			>
				<span
					className={cn(SLIDER_FILL, FILL)}
					style={{ flexGrow: at - min }}
				/>
				<span
					className={cn(SLIDER_REST, REST)}
					style={{ flexGrow: max - at }}
				/>
				<Base.Thumb
					aria-label={label}
					getAriaValueText={said ? (_, value) => said(value) : undefined}
					className={cn(THUMB, ended && "opacity-0")}
				>
					<span className={cn(SLIDER_THUMB, KNOB)}>
						<span className={WASH} />
					</span>
				</Base.Thumb>
			</Base.Control>
		</Base.Root>
	);
}
