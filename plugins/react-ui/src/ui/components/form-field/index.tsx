import { Field } from "@base-ui/react/field";
import { cn } from "@slotform/ui-core/cn";
import type {
	ChangeKind,
	FieldBinding,
	FieldControl,
	Run,
	Runs,
} from "@slotform/ui-core/descriptors";
import { markedRuns } from "@slotform/ui-core/form";
import { type Draft, useFieldDraft } from "@slotform/ui-core/react/acts";
import { FieldOwned } from "@slotform/ui-core/react/field";
import { useOptions } from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import type { Datum } from "@slotform/ui-core/read";
import {
	DEFINITION_BOX,
	DEFINITION_BOX_AREA,
	DEFINITION_LABEL,
	DEFINITION_LINE,
	DEFINITION_NAME,
	DEFINITION_NAME_AREA,
	DEFINITION_UNDER,
	DEFINITION_VALUE,
	FIELD_ALONE,
	FIELD_ALONE_LINE,
	FIELD_ALONE_LINE_AREA,
	FIELD_ALONE_ROW,
	FIELD_ALONE_ROW_AREA,
	FIELD_ALONE_UNDER,
	FIELD_ERROR_LINE,
	FIELD_OPTIONAL,
	FIELD_OPTIONAL_BOX,
	FIELD_OPTIONAL_LABEL,
	FIELD_OPTIONAL_LINE,
	FIELD_OPTIONAL_NAME,
	FIELD_SPLIT,
	FIELD_SPLIT_FREE,
	FIELD_SPLIT_TEXT,
	FIELD_SPLIT_VALUE,
} from "@slotform/ui-core/roster/form-field";
import { ROW_END, row } from "@slotform/ui-core/roster/row";
import { FLOW_IN, text } from "@slotform/ui-core/roster/shared";
import { partRuns, partText } from "@slotform/ui-core/runs";
import {
	type FocusEvent,
	type ReactNode,
	useEffect,
	useId,
	useMemo,
	useRef,
} from "react";
import { ChangeMark } from "../../atoms/status/change.tsx";
import type { Closed } from "../../lib/closed.ts";
import { RunText } from "../../lib/code.tsx";
import { type FieldedKey, GroupName } from "../../lib/field.ts";
import { focusFirst } from "../../lib/focus.ts";
import { InputBase } from "../input/base.tsx";
import type { ProseProps, TextInputProps } from "../input/index.tsx";
import { ProseBase } from "../input/prose.tsx";
import { PickBody } from "../picker/body.tsx";
import { FieldTrigger } from "../picker/field.tsx";
import type { PickerProps } from "../picker/index.tsx";
import { PickerListBase, type PickerListProps } from "../picker-list/index.tsx";
import {
	type PickerSegmentsProps,
	SegmentsBase,
} from "../picker-segments/index.tsx";
import { ASIDE, ASIDE_LABEL, ASIDE_LINE, STACKED_BOX } from "../row/index.tsx";
import { SliderBase } from "../slider/base.tsx";
import type { SliderProps } from "../slider/index.tsx";
import { SwitchBase } from "../switch/base.tsx";
import type { SwitchProps } from "../switch/index.tsx";

const STACKED_OPTIONAL_NAME = "definitions-stacked:pt-0";
const STACKED_NAME_AREA = "definitions-stacked:mt-0";
const STACKED_SPLIT =
	"definitions-stacked:flex-col definitions-stacked:items-stretch";
const STACKED_SPLIT_VALUE = "definitions-stacked:w-auto";
const STACKED_SPLIT_FREE = "definitions-stacked:max-w-full";
const STACKED_ALONE_ROW =
	"[.rows-host>&]:definitions-stacked:flex [.rows-host>&]:definitions-stacked:flex-col [.rows-host>&]:definitions-stacked:items-stretch";
const STACKED_ALONE_ROW_AREA =
	"[.rows-host>&]:definitions-stacked:items-stretch";
const STACKED_ALONE_LINE_AREA = "[.rows-host>*>&]:definitions-stacked:mt-0";
const STACKED_ALONE_UNDER = "[.rows-host>*>&]:definitions-stacked:col-start-1";
const VALUE_LINE = "flex items-center min-w-0";
const END_GROUP = "flex shrink-0 items-center ms-auto h-line-body";
const DISABLED = "text-ink-disabled";
const LABEL = "wrap-normal";
const NAME_GROWS = "grow";
const TOGGLE_GRID =
	"touch:grid touch:grid-cols-subgrid definitions-stacked:grid definitions-stacked:grid-cols-subgrid";
const TOGGLE_UNDER =
	"touch:col-start-1 touch:col-span-2 definitions-stacked:col-start-1 definitions-stacked:col-span-2";
interface FormFieldBase extends Closed {
	change?: ChangeKind;
	label: string;
	description?: string;
	optional?: boolean;
	split?: boolean;
	disabled?: boolean;
}

type PickerLess<P, K extends string = FieldedKey> = P extends unknown
	? Omit<P, K>
	: never;

interface Controls<S extends string | null, O extends string, T> {
	input: TextInputProps;
	textArea: ProseProps;
	picker: PickerLess<PickerProps<S>, FieldedKey | "fit">;
	switch: Omit<SwitchProps, FieldedKey>;
	slider: Omit<SliderProps, FieldedKey>;
	list: PickerLess<PickerListProps<O, T>, FieldedKey | "headed">;
	segments: PickerLess<PickerSegmentsProps, FieldedKey>;
}
type ControlKind = keyof Controls<string, string, unknown>;
type Never<C> = { [K in keyof C]?: never };
type OneOf<C> = {
	[K in keyof C]: Pick<C, K> & Never<Omit<C, K>>;
}[keyof C];

type FormFieldProps<
	V = unknown,
	S extends string | null = string,
	O extends string = string,
	T = unknown,
> = FormFieldBase &
	(
		| (OneOf<Controls<S, O, T>> & {
				field?: never;
				error?: Run | Runs;
				children?: never;
		  })
		| (Never<Controls<S, O, T>> &
				(
					| {
							field?: never;
							error?: Run | Runs;
							children?: ReactNode;
					  }
					| {
							field: FieldBinding<V>;
							error?: never;
							children: (control: FieldControl<V>) => ReactNode;
					  }
				))
	);

type Body = FormFieldBase & {
	field?: FieldBinding<unknown>;
	error?: Run | Runs;
	children?: ReactNode | ((control: FieldControl<unknown>) => ReactNode);
	alone?: boolean;
	seek?: object;
	onLeave?: () => void;
} & Partial<Controls<string | null, string, unknown>>;

interface Held {
	draft: Draft<unknown>;
	label: string;
	disabled: boolean | undefined;
	error: string | undefined;
}

function FieldPick({
	picker,
	draft,
	label,
	disabled,
	error,
}: Held & { picker: NonNullable<Body["picker"]> }) {
	return (
		<PickBody<string | null>
			label={label}
			act={picker.act}
			draft={
				draft as Draft<string | null | readonly (string | null)[] | undefined>
			}
			onChange={picker.onChange}
			listed={useOptions(picker.options)}
			line="lone"
			trigger={(face) => (
				<FieldTrigger
					face={face}
					label={label}
					fit="field"
					hint={picker.placeholder}
					invalid={Boolean(error)}
					disabled={disabled === true}
				/>
			)}
		/>
	);
}

const CONTROLS: Record<
	ControlKind,
	{
		saved: (props: Body) => Datum<unknown>;
		draw: (props: Body, held: Held) => ReactNode;
		splits: boolean;
	}
> = {
	input: {
		saved: ({ input }) => input?.value,
		draw: ({ input }, { draft }) =>
			input && <InputBase {...input} draft={draft as Draft<string>} />,
		splits: true,
	},
	textArea: {
		saved: ({ textArea }) => textArea?.value,
		draw: ({ textArea }, { draft }) =>
			textArea && <ProseBase {...textArea} draft={draft as Draft<string>} />,
		splits: false,
	},
	picker: {
		saved: ({ picker }) => picker?.value,
		draw: ({ picker }, held) =>
			picker && <FieldPick picker={picker} {...held} />,
		splits: true,
	},
	switch: {
		saved: (props) => props.switch?.checked,
		draw: (props, { draft, label }) =>
			props.switch && (
				<SwitchBase
					{...props.switch}
					draft={draft as Draft<boolean>}
					label={label}
				/>
			),
		splits: true,
	},
	slider: {
		saved: ({ slider }) => slider?.value,
		draw: ({ slider }, { draft, label }) =>
			slider && (
				<SliderBase {...slider} draft={draft as Draft<number>} label={label} />
			),
		splits: false,
	},
	list: {
		saved: ({ list }) => list?.value,
		draw: ({ list }, { draft, label }) =>
			list && (
				<PickerListBase
					{...list}
					label={label}
					draft={draft as Draft<string | null | readonly string[]>}
				/>
			),
		splits: false,
	},
	segments: {
		saved: ({ segments }) => segments?.value,
		draw: ({ segments }, { draft, label }) =>
			segments && (
				<SegmentsBase
					{...segments}
					draft={draft as Draft<string>}
					label={label}
				/>
			),
		splits: false,
	},
};
const PRECEDENCE = [
	"input",
	"textArea",
	"picker",
	"switch",
	"slider",
	"list",
	"segments",
] as const satisfies readonly ControlKind[];
type Listed<L extends readonly ControlKind[]> = [
	Exclude<ControlKind, L[number]>,
] extends [never]
	? L
	: never;
const KINDS: Listed<typeof PRECEDENCE> = PRECEDENCE;

type Form = "field" | ControlKind;

function controlOf(
	props: Body,
	kind: ControlKind | undefined,
	held: Held,
): ReactNode {
	if (kind !== undefined) return CONTROLS[kind].draw(props, held);
	const { field, children } = props;
	if (typeof children !== "function")
		return <FieldOwned value>{children}</FieldOwned>;
	return field ? (
		<FieldOwned value>
			{children({
				value: field.value,
				onChange: field.onChange,
				onCommit: field.onCommit,
			})}
		</FieldOwned>
	) : null;
}

export function FieldBody(props: Body) {
	const { label, description, optional, disabled, change, alone, split } =
		props;
	const words = useWords();
	const kind = KINDS.find((each) => props[each]);
	const { draft, refused } = useFieldDraft(
		kind === undefined ? undefined : CONTROLS[kind].saved(props),
	);
	const given =
		refused === undefined
			? props.field
				? props.field.error
				: props.error
			: markedRuns(refused);
	const worded = given === undefined ? "" : partText(given);
	const error = worded === "" ? undefined : worded;
	const errorLine =
		given === undefined ? null : <RunText runs={partRuns(given)} whole />;
	const control = controlOf(props, kind, { draft, label, disabled, error });
	const form: Form = kind ?? "field";
	const root = useRef<HTMLDivElement>(null);
	const { seek, onLeave } = props;
	useEffect(() => {
		if (seek) focusFirst(root.current);
	}, [seek]);
	const onBlur =
		onLeave &&
		((event: FocusEvent<HTMLDivElement>) => {
			const { relatedTarget } = event;
			if (
				!(
					relatedTarget instanceof Node &&
					event.currentTarget.contains(relatedTarget)
				)
			)
				onLeave();
		});
	const labelId = useId();
	const groupName = useMemo(() => ({ labelledBy: labelId }), [labelId]);
	const atEnd = form === "switch";
	const area = form === "textArea";
	const splits =
		split === true && !alone && (kind === undefined || CONTROLS[kind].splits);
	const stacked =
		optional === true && !area && form !== "slider" && !alone && !splits;
	const labelled = optional ? (
		<span>
			{label}
			<span className={cn(text({ role: "meta" }), FIELD_OPTIONAL)}>
				{words.optional}
			</span>
		</span>
	) : (
		label
	);
	const name = cn(
		text({ role: "body" }),
		DEFINITION_NAME,
		area && !alone && cn(DEFINITION_NAME_AREA, STACKED_NAME_AREA),
		alone && atEnd && NAME_GROWS,
		LABEL,
		stacked && cn(FIELD_OPTIONAL_NAME, STACKED_OPTIONAL_NAME),
		disabled && DISABLED,
	);
	const named = (
		<Field.Label
			nativeLabel={form !== "picker"}
			render={form === "picker" ? <div /> : undefined}
			className={name}
		>
			{labelled}
		</Field.Label>
	);
	const under = alone
		? cn(FIELD_ALONE_UNDER, STACKED_ALONE_UNDER)
		: splits
			? undefined
			: cn(DEFINITION_UNDER, atEnd && TOGGLE_UNDER);
	const said = error ? (
		<Field.Error
			key={error}
			match
			className={cn(FIELD_ERROR_LINE, FLOW_IN, under)}
		>
			{errorLine}
		</Field.Error>
	) : description ? (
		<Field.Description className={cn(text({ role: "meta" }), under)}>
			{description}
		</Field.Description>
	) : null;
	const mark = change ? <ChangeMark kind={change} /> : null;
	const groupLine = (place?: string) =>
		error || description ? (
			<p
				key={error}
				className={cn(
					error ? cn(FIELD_ERROR_LINE, FLOW_IN) : text({ role: "meta" }),
					place,
				)}
			>
				{error ? errorLine : description}
			</p>
		) : null;
	if (alone) {
		const group = form === "list" || form === "segments";
		const lined = !atEnd && !group && form !== "slider";
		const head =
			form === "slider" ? (
				mark
			) : (
				<div
					className={cn(
						FIELD_ALONE_LINE,
						lined && area && cn(FIELD_ALONE_LINE_AREA, STACKED_ALONE_LINE_AREA),
					)}
				>
					{mark}
					{group ? (
						<p id={labelId} className={name}>
							{labelled}
						</p>
					) : (
						named
					)}
					{atEnd ? (
						<span className={cn(ROW_END, END_GROUP)}>{control}</span>
					) : null}
				</div>
			);
		const body = group ? (
			<GroupName value={groupName}>{control}</GroupName>
		) : atEnd ? null : (
			control
		);
		if (group)
			return (
				<div ref={root} className={FIELD_ALONE}>
					{head}
					{body}
					{groupLine()}
				</div>
			);
		return (
			<Field.Root
				onBlur={onBlur}
				ref={root}
				invalid={Boolean(error)}
				disabled={disabled}
				className={cn(
					FIELD_ALONE,
					lined && cn(FIELD_ALONE_ROW, STACKED_ALONE_ROW),
					lined && area && cn(FIELD_ALONE_ROW_AREA, STACKED_ALONE_ROW_AREA),
				)}
			>
				{head}
				{body}
				{said}
			</Field.Root>
		);
	}
	if (form === "list" || form === "segments") {
		const title = (
			<p id={labelId} className={name}>
				{labelled}
			</p>
		);
		return (
			<div
				ref={root}
				className={cn(
					row({ state: "rest" }),
					DEFINITION_BOX,
					STACKED_BOX,
					stacked && FIELD_OPTIONAL_BOX,
				)}
			>
				<span className={DEFINITION_LABEL}>{title}</span>
				<div
					className={cn(
						DEFINITION_LINE,
						VALUE_LINE,
						stacked && FIELD_OPTIONAL_LINE,
					)}
				>
					{mark}
					<div className={DEFINITION_VALUE}>
						<GroupName value={groupName}>{control}</GroupName>
					</div>
				</div>
				{groupLine(DEFINITION_UNDER)}
			</div>
		);
	}
	if (splits)
		return (
			<Field.Root
				onBlur={onBlur}
				ref={root}
				invalid={Boolean(error)}
				disabled={disabled}
				className={cn(row({ state: "rest" }), FIELD_SPLIT, STACKED_SPLIT)}
			>
				<div className={FIELD_SPLIT_TEXT}>
					<div className={FIELD_ALONE_LINE}>
						{mark}
						{named}
					</div>
					{said}
				</div>
				<div
					className={
						atEnd
							? cn(ROW_END, END_GROUP)
							: form === "field"
								? cn(FIELD_SPLIT_FREE, STACKED_SPLIT_FREE)
								: cn(FIELD_SPLIT_VALUE, STACKED_SPLIT_VALUE)
					}
				>
					{control}
				</div>
			</Field.Root>
		);
	return (
		<Field.Root
			onBlur={onBlur}
			ref={root}
			invalid={Boolean(error)}
			disabled={disabled}
			className={cn(
				row({ state: "rest" }),
				DEFINITION_BOX,
				STACKED_BOX,
				area && DEFINITION_BOX_AREA,
				stacked && FIELD_OPTIONAL_BOX,
				atEnd && cn(ASIDE, TOGGLE_GRID),
			)}
		>
			<span
				className={cn(
					DEFINITION_LABEL,
					atEnd && ASIDE_LABEL,
					stacked && said && FIELD_OPTIONAL_LABEL,
				)}
			>
				{form === "slider" ? null : named}
			</span>
			<div
				className={cn(
					DEFINITION_LINE,
					VALUE_LINE,
					stacked && FIELD_OPTIONAL_LINE,
					atEnd && ASIDE_LINE,
				)}
			>
				{mark}
				{atEnd ? (
					<span className={cn(ROW_END, END_GROUP)}>{control}</span>
				) : (
					<div className={DEFINITION_VALUE}>{control}</div>
				)}
			</div>
			{said}
		</Field.Root>
	);
}

/** One row of its form: the label (the body role) in the label column, as wide as the form's widest, the control filling the value line (a switch at its end) and the description (meta) or the error under the control; on touch, and in a Pane too narrow for a label and a value side by side (`definitionsOneRow`), the label stands over the control, but for a toggle, which keeps its label's line. */
export function FormField<
	V,
	S extends string | null = string,
	O extends string = string,
	T = unknown,
>(props: FormFieldProps<V, S, O, T>) {
	return <FieldBody {...(props as Body)} />;
}
