import { Field as Base } from "@base-ui/react/field";
import { cn } from "@slotform/ui-core/cn";
import type { ChangeKind } from "@slotform/ui-core/descriptors";
import { markedRuns } from "@slotform/ui-core/form";
import { type Draft, useFieldDraft } from "@slotform/ui-core/react/acts";
import { FieldOwned } from "@slotform/ui-core/react/field";
import { useWords } from "@slotform/ui-core/react/words";
import type { Datum } from "@slotform/ui-core/read";
import {
	DEFINITION_ASIDE,
	DEFINITION_ASIDE_LABEL,
	DEFINITION_ASIDE_LINE,
	DEFINITION_BOX,
	DEFINITION_BOX_AREA,
	DEFINITION_LABEL,
	DEFINITION_LINE,
	DEFINITION_NAME,
	DEFINITION_NAME_AREA,
	DEFINITION_STACKED,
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
import { CENTRED, FLOW_IN, text } from "@slotform/ui-core/roster/shared";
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
import { type Fielded, GroupName } from "../../lib/field.ts";
import { firstTabbable } from "../../lib/focus.ts";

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
const END_GROUP = "flex shrink-0 items-center ms-auto h-line-body";
const DISABLED = "text-ink-disabled";
const LABEL = "wrap-normal";
const NAME_GROWS = "grow";
const TOGGLE_GRID =
	"touch:grid touch:grid-cols-subgrid definitions-stacked:grid definitions-stacked:grid-cols-subgrid";
const TOGGLE_UNDER =
	"touch:col-start-1 touch:col-span-2 definitions-stacked:col-start-1 definitions-stacked:col-span-2";

type FieldLayout = "beside" | "top" | "end" | "own" | "group";

/** What a field draws around its control, and where it stands. */
export interface FieldFacts extends Closed, Fielded {
	change?: ChangeKind;
	split?: boolean;
	disabled?: boolean;
	alone?: boolean;
	seek?: object;
	onLeave?: () => void;
}

interface Held<T> {
	draft: Draft<T>;
	label: string;
	disabled: boolean | undefined;
	error: string | undefined;
}

interface FieldProps<T> extends FieldFacts {
	saved: Datum<T>;
	layout: FieldLayout;
	nativeLabel?: boolean;
	free?: boolean;
	children: (held: Held<T>) => ReactNode;
}

/** One row of its form: the label (the body role) in the label column, as wide as the form's widest, the control filling the value line (a switch at its end) and the description (meta) or the error under the control; on touch, and in a Pane too narrow for a label and a value side by side (`definitionsOneRow`), the label stands over the control, but for a toggle, which keeps its label's line. */
export function Field<T>(props: FieldProps<T>) {
	const {
		label,
		description,
		optional,
		disabled,
		change,
		alone,
		split,
		layout,
		nativeLabel = true,
		free,
	} = props;
	const words = useWords();
	const { draft, refused } = useFieldDraft(props.saved);
	const given = refused === undefined ? props.error : markedRuns(refused);
	const worded = given === undefined ? "" : partText(given);
	const error = worded === "" ? undefined : worded;
	const errorLine =
		given === undefined ? null : <RunText runs={partRuns(given)} whole />;
	const control = props.children({ draft, label, disabled, error });
	const root = useRef<HTMLDivElement>(null);
	const { seek, onLeave } = props;
	useEffect(() => {
		if (seek) firstTabbable(root.current)?.focus();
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
	const atEnd = layout === "end";
	const area = layout === "top";
	const own = layout === "own";
	const group = layout === "group";
	const splits = split === true && !alone && (atEnd || layout === "beside");
	const stacked = optional === true && !area && !alone && !splits;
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
		<Base.Label
			nativeLabel={nativeLabel}
			render={nativeLabel ? undefined : <div />}
			className={name}
		>
			{labelled}
		</Base.Label>
	);
	let under: string | undefined;
	if (alone) under = cn(FIELD_ALONE_UNDER, STACKED_ALONE_UNDER);
	else if (!splits) under = cn(DEFINITION_UNDER, atEnd && TOGGLE_UNDER);
	const line = error ? cn(FIELD_ERROR_LINE, FLOW_IN) : text({ role: "meta" });
	let said: ReactNode = null;
	if (error)
		said = (
			<Base.Error key={error} match className={cn(line, under)}>
				{errorLine}
			</Base.Error>
		);
	else if (description)
		said = (
			<Base.Description className={cn(line, under)}>
				{description}
			</Base.Description>
		);
	const mark = change ? <ChangeMark kind={change} /> : null;
	const groupLine = (place?: string) =>
		error || description ? (
			<p key={error} className={cn(line, place)}>
				{error ? errorLine : description}
			</p>
		) : null;
	const groupTitle = (
		<p id={labelId} className={name}>
			{labelled}
		</p>
	);
	const rooted = {
		onBlur,
		ref: root,
		invalid: Boolean(error),
		disabled,
	};
	if (alone) {
		const lined = !atEnd && !group && !own;
		const head = own ? (
			mark
		) : (
			<div
				className={cn(
					FIELD_ALONE_LINE,
					lined && area && cn(FIELD_ALONE_LINE_AREA, STACKED_ALONE_LINE_AREA),
				)}
			>
				{mark}
				{group ? groupTitle : named}
				{atEnd ? (
					<span className={cn(ROW_END, END_GROUP)}>{control}</span>
				) : null}
			</div>
		);
		let body: ReactNode = control;
		if (group) body = <GroupName value={groupName}>{control}</GroupName>;
		else if (atEnd) body = null;
		if (group)
			return (
				<div ref={root} className={FIELD_ALONE}>
					{head}
					{body}
					{groupLine()}
				</div>
			);
		return (
			<Base.Root
				{...rooted}
				className={cn(
					FIELD_ALONE,
					lined && cn(FIELD_ALONE_ROW, STACKED_ALONE_ROW),
					lined && area && cn(FIELD_ALONE_ROW_AREA, STACKED_ALONE_ROW_AREA),
				)}
			>
				{head}
				{body}
				{said}
			</Base.Root>
		);
	}
	if (group) {
		return (
			<div
				ref={root}
				className={cn(
					row({ state: "rest" }),
					DEFINITION_BOX,
					DEFINITION_STACKED,
					stacked && FIELD_OPTIONAL_BOX,
				)}
			>
				<span className={DEFINITION_LABEL}>{groupTitle}</span>
				<div
					className={cn(
						DEFINITION_LINE,
						CENTRED,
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
	let valueBox = cn(FIELD_SPLIT_VALUE, STACKED_SPLIT_VALUE);
	if (atEnd) valueBox = cn(ROW_END, END_GROUP);
	else if (free) valueBox = cn(FIELD_SPLIT_FREE, STACKED_SPLIT_FREE);
	if (splits)
		return (
			<Base.Root
				{...rooted}
				className={cn(row({ state: "rest" }), FIELD_SPLIT, STACKED_SPLIT)}
			>
				<div className={FIELD_SPLIT_TEXT}>
					<div className={FIELD_ALONE_LINE}>
						{mark}
						{named}
					</div>
					{said}
				</div>
				<div className={valueBox}>{control}</div>
			</Base.Root>
		);
	return (
		<Base.Root
			{...rooted}
			className={cn(
				row({ state: "rest" }),
				DEFINITION_BOX,
				DEFINITION_STACKED,
				area && DEFINITION_BOX_AREA,
				stacked && FIELD_OPTIONAL_BOX,
				atEnd && cn(DEFINITION_ASIDE, TOGGLE_GRID),
			)}
		>
			<span
				className={cn(
					DEFINITION_LABEL,
					atEnd && DEFINITION_ASIDE_LABEL,
					stacked && said && FIELD_OPTIONAL_LABEL,
				)}
			>
				{named}
			</span>
			<div
				className={cn(
					DEFINITION_LINE,
					CENTRED,
					stacked && FIELD_OPTIONAL_LINE,
					atEnd && DEFINITION_ASIDE_LINE,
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
		</Base.Root>
	);
}

/** A field around a control that holds no draft of its own: the control draws bare in it, and splits at its own width. */
export function FieldAround(props: { field: FieldFacts; children: ReactNode }) {
	return (
		<Field {...props.field} saved={undefined} layout="beside" free>
			{() => <FieldOwned value>{props.children}</FieldOwned>}
		</Field>
	);
}
