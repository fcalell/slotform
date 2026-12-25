import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cn } from "@slotform/ui-core/cn";
import type { ChoiceSegment } from "@slotform/ui-core/descriptors";
import type { Draft } from "@slotform/ui-core/react/acts";
import { FieldOwned } from "@slotform/ui-core/react/field";
import type { Datum } from "@slotform/ui-core/read";
import {
	SEGMENT_CHOSEN,
	SEGMENT_IDLE,
	SEGMENT_TRACK,
	segment,
	segmentLabel,
} from "@slotform/ui-core/roster/picker";
import { use, useLayoutEffect, useRef } from "react";
import { useHeldDraft } from "../../../lib/act.ts";
import type { Closed } from "../../../lib/closed.ts";
import { GroupName } from "../../../lib/field.ts";
import { PAINT_CONTROL_HIDDEN } from "../../../lib/paint.tsx";
import { Field, type FieldFacts } from "../form-field/index.tsx";

/** A segment track's frame: one line that scrolls sideways where its segments do not fit. Outside the package's exports. */
export const TRACK = cn(
	SEGMENT_TRACK,
	"relative inline-flex shrink-0 min-w-0 max-w-full! items-center w-fit overflow-x-auto scrollbar-none scroll-fade-x",
);
const SEGMENT =
	"group relative inline-flex shrink-0 items-center justify-center focus-ring-inside";
const IDLE_LABEL = "group-hover:text-ink-body";
const LABEL = "truncate max-w-measure-short";

/** A segment's look, chosen or idle. Outside the package's exports. */
export const segmentLook = (chosen: boolean) =>
	cn(
		segment({ state: chosen ? "selected" : "idle" }),
		SEGMENT,
		chosen ? SEGMENT_CHOSEN : SEGMENT_IDLE,
	);

/** A segment's label, chosen or idle. Outside the package's exports. */
export function SegmentLabel(props: { chosen: boolean; label: string }) {
	const { chosen } = props;
	return (
		<span
			className={cn(
				segmentLabel({ state: chosen ? "selected" : "idle" }),
				LABEL,
				!chosen && IDLE_LABEL,
			)}
		>
			{props.label}
		</span>
	);
}

const CHOSEN =
	'[role="radio"][aria-checked="true"], [role="tab"][aria-selected="true"], [aria-current="page"]';

/** Scrolls a track's chosen segment into view within the track whenever `chosen` changes or the track resizes. Outside the package's exports. */
export function useReveal(chosen: string) {
	const track = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		const box = track.current;
		if (!box) return;
		const reveal = () =>
			box.querySelector(CHOSEN)?.scrollIntoView({
				inline: "nearest",
				block: "nearest",
			});
		reveal();
		const watch = new ResizeObserver(reveal);
		watch.observe(box);
		return () => watch.disconnect();
	}, [chosen]);
	return track;
}

/** The segments over choices on the `draft` their host holds: a field hosts the draft and draws a rejection in its own line. Outside the package's exports. */
export function SegmentsBase<V extends string = string>(props: {
	label: string;
	disabled?: boolean;
	options: readonly ChoiceSegment<V>[];
	draft: Draft<V>;
	onChange: (value: V) => unknown;
}) {
	const { draft } = props;
	const ended = draft.ended;
	const painted = draft.painted && !ended;
	const chosenValue = draft.painted ? "" : draft.value;
	const named = use(GroupName);
	const track = useReveal(chosenValue);
	return (
		<RadioGroup<V | "">
			ref={track}
			aria-label={named ? undefined : props.label}
			aria-labelledby={named?.labelledBy}
			aria-describedby={named?.describedBy}
			aria-invalid={named?.invalid || undefined}
			disabled={props.disabled}
			value={chosenValue}
			onValueChange={(next) => {
				if (next !== "") draft.change(next, () => props.onChange(next));
			}}
			inert={painted || undefined}
			aria-disabled={ended || undefined}
			className={cn(TRACK, painted && PAINT_CONTROL_HIDDEN)}
		>
			{props.options.map((option) => {
				const chosen = option.value === chosenValue;
				return (
					<Radio.Root
						key={option.value}
						value={option.value}
						nativeButton
						render={<button type="button" />}
						className={segmentLook(chosen)}
					>
						<SegmentLabel chosen={chosen} label={option.label} />
					</Radio.Root>
				);
			})}
		</RadioGroup>
	);
}

/** The view switch over a few choices, one chosen. */
export interface PickerSegmentsProps<V extends string = string> extends Closed {
	/** What it switches, the control's name (a short phrase; wraps). */
	label: string;
	/** Under the label placed alone (a sentence; wraps). */
	description?: string;
	/** The options in order, each a word up to the short measure; the track scrolls sideways where the segments do not fit, so no label is cut for room. */
	options: readonly ChoiceSegment<V>[];
	/** The chosen option's value. A selection paints the track, inert, until its read lands and follows it until the viewer chooses. Once its read ended the control stands with no value and a change says why instead. */
	value: Datum<NoInfer<V>>;
	/** Hears the chosen option's value. Return the save's promise and the viewer's value holds while it pends; a refusal puts it back, with its reason. */
	onChange: (value: NoInfer<V>) => unknown;
}

/** Segments in their field, the label naming their group, the field hosting the draft. Outside the package's exports. */
export function SegmentsField<V extends string = string>({
	field,
	value,
	options,
	onChange,
}: Omit<PickerSegmentsProps<V>, "label" | "description"> & {
	field: FieldFacts;
}) {
	return (
		<Field {...field} saved={value} layout="group">
			{({ draft, label, disabled }) => (
				<SegmentsBase<V>
					label={label}
					disabled={disabled}
					options={options}
					draft={draft}
					onChange={onChange}
				/>
			)}
		</Field>
	);
}

/** Segments over a few choices, one chosen: a view switch; alone it stands under its label, in a form field it fills the value. */
export function PickerSegments<V extends string = string>(
	props: PickerSegmentsProps<V>,
) {
	const owned = use(FieldOwned);
	const { label, description, value, options, onChange } = props;
	if (!owned)
		return (
			<SegmentsField<V>
				field={{ label, description, alone: true }}
				value={value}
				options={options}
				onChange={onChange}
			/>
		);
	return (
		<HeldSegments<V>
			label={label}
			options={options}
			value={value}
			onChange={onChange}
		/>
	);
}

function HeldSegments<V extends string>(
	props: Omit<PickerSegmentsProps<V>, "description">,
) {
	return (
		<SegmentsBase<V>
			label={props.label}
			options={props.options}
			draft={useHeldDraft<V>(props.value)}
			onChange={props.onChange}
		/>
	);
}
