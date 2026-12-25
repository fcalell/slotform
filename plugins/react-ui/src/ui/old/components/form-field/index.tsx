import { Field as Base } from "@base-ui/react/field";
import { cn } from "@slotform/ui-core/cn";
import type { ChangeKind } from "@slotform/ui-core/descriptors";
import { markedRuns } from "@slotform/ui-core/form";
import { type Draft, useFieldDraft } from "@slotform/ui-core/react/acts";
import { FieldOwned } from "@slotform/ui-core/react/field";
import { useWords } from "@slotform/ui-core/react/words";
import type { Datum } from "@slotform/ui-core/read";
import {
	FIELD,
	FIELD_AT_END,
	FIELD_ERROR_LINE,
	FIELD_HEAD,
	FIELD_LINE,
	FIELD_NAME,
	FIELD_OPTIONAL,
	FIELD_SPLIT,
	FIELD_SPLIT_FREE,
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
import type { Closed } from "../../../lib/closed.ts";
import { RunText } from "../../../lib/code.tsx";
import { type Fielded, GroupName } from "../../../lib/field.ts";
import { firstTabbable } from "../../../lib/focus.ts";
import { ChangeMark } from "../../atoms/status/change.tsx";

const END = "flex shrink-0 items-center h-line-body";
const DISABLED = "text-ink-disabled";
const GROWS = "grow";

const FIELD_ROOT = "[data-field]";

type FieldLayout = "line" | "block" | "end" | "own" | "group";

/** What a field draws around its control, and where it stands. */
export interface FieldFacts extends Closed, Fielded {
	change?: ChangeKind;
	split?: boolean;
	disabled?: boolean;
	alone?: boolean;
	seek?: object;
	/** A `Form` holds the field's edits and draws its refusals: the control keeps no copy of its own. */
	owned?: boolean;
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

/** One field: its label over its control (the body role) with `optional` and its change mark on the label's line, the description under the label (meta), and the error under the control, so nothing above the error moves as it shows. A switch stands at the end of its label's line, and a field that saves itself (`split`) holds a one-line control at the end of its label's line where the page is wide enough for both. */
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
	const { draft, refused } = useFieldDraft(props.saved, props.owned);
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
			const { currentTarget, relatedTarget } = event;
			if (
				relatedTarget instanceof Element &&
				!currentTarget.contains(relatedTarget) &&
				relatedTarget.closest(FIELD_ROOT)
			)
				onLeave();
		});
	const id = useId();
	const labelId = `${id}-label`;
	const hintId = `${id}-hint`;
	const errorId = `${id}-error`;
	const invalid = error !== undefined;
	const hinted = Boolean(description);
	const groupName = useMemo(() => {
		const said = [hinted ? hintId : "", invalid ? errorId : ""].filter(Boolean);
		return {
			labelledBy: labelId,
			describedBy: said.length > 0 ? said.join(" ") : undefined,
			invalid,
		};
	}, [labelId, hintId, errorId, hinted, invalid]);
	const group = layout === "group";
	const name = cn(text({ role: "body" }), FIELD_NAME, disabled && DISABLED);
	const labelled = optional ? (
		<>
			{label}{" "}
			<span className={cn(text({ role: "meta" }), FIELD_OPTIONAL)}>
				{words.optional}
			</span>
		</>
	) : (
		label
	);
	const named = group ? (
		<p id={labelId} className={name}>
			{labelled}
		</p>
	) : (
		<Base.Label
			nativeLabel={nativeLabel}
			render={nativeLabel ? undefined : <div />}
			className={name}
		>
			{labelled}
		</Base.Label>
	);
	const hintLook = text({ role: "meta" });
	const groupHint = hinted ? (
		<p id={hintId} className={hintLook}>
			{description}
		</p>
	) : null;
	const fieldHint = hinted ? (
		<Base.Description className={hintLook}>{description}</Base.Description>
	) : null;
	const hint = group ? groupHint : fieldHint;
	const errorLook = cn(FIELD_ERROR_LINE, FLOW_IN);
	const groupError = invalid ? (
		<p id={errorId} key={error} className={errorLook}>
			{errorLine}
		</p>
	) : null;
	const fieldError = invalid ? (
		<Base.Error key={error} match className={errorLook}>
			{errorLine}
		</Base.Error>
	) : null;
	const refusal = group ? groupError : fieldError;
	const head = (
		<div className={cn(FIELD_HEAD, GROWS)}>
			<div className={FIELD_LINE}>
				{named}
				{change ? <ChangeMark kind={change} /> : null}
			</div>
			{hint}
		</div>
	);
	const boxed = group ? (
		<GroupName value={groupName}>{control}</GroupName>
	) : (
		control
	);
	const body = () => {
		if (layout === "own")
			return (
				<>
					{control}
					{hint}
				</>
			);
		if (layout === "end")
			return (
				<div className={FIELD_AT_END}>
					{head}
					<span className={cn(ROW_END, END)}>{control}</span>
				</div>
			);
		if (split && layout === "line")
			return (
				<div className={FIELD_SPLIT}>
					{head}
					<div className={free ? FIELD_SPLIT_FREE : FIELD_SPLIT_VALUE}>
						{control}
					</div>
				</div>
			);
		return (
			<>
				{head}
				{boxed}
			</>
		);
	};
	const rooted = {
		onBlur,
		ref: root,
		"data-field": "",
		className: cn(alone ? undefined : row({ state: "rest" }), FIELD),
	};
	if (group)
		return (
			<div {...rooted}>
				{body()}
				{refusal}
			</div>
		);
	return (
		<Base.Root {...rooted} invalid={invalid} disabled={disabled}>
			{body()}
			{refusal}
		</Base.Root>
	);
}

/** A field around a control that holds no draft of its own: the control draws bare in it, and splits at its own width. */
export function FieldAround(props: { field: FieldFacts; children: ReactNode }) {
	return (
		<Field {...props.field} saved={undefined} layout="line" free>
			{() => <FieldOwned value>{props.children}</FieldOwned>}
		</Field>
	);
}
