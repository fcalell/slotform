import type { Offered } from "@slotform/ui-core/acts";
import { cn } from "@slotform/ui-core/cn";
import type {
	ChoiceTerm,
	EitherPick,
	Rule,
	RuleValue,
	SliderTerm,
	SwitchTerm,
} from "@slotform/ui-core/descriptors";
import { useOffer } from "@slotform/ui-core/react/acts";
import { useArrivals } from "@slotform/ui-core/react/arrive";
import { useWords } from "@slotform/ui-core/react/words";
import { FIELD_ERROR_LINE } from "@slotform/ui-core/roster/form-field";
import { RULE_ROW, RULES, ruleArrow } from "@slotform/ui-core/roster/rules";
import { BLOCK_IN, FLOW_IN } from "@slotform/ui-core/roster/shared";
import { isTyped, marked, pairSet, ruleName } from "@slotform/ui-core/rules";
import { Fragment, type ReactNode, useId, useMemo, useState } from "react";
import { type Act, useHeldDraft } from "../../../lib/act.ts";
import type { Closed } from "../../../lib/closed.ts";
import { Icon } from "../../atoms/icon/index.tsx";
import { ActFace } from "../button/face.tsx";
import { Button } from "../button/index.tsx";
import { HeldInput } from "../input/base.tsx";
import { HeldPick } from "../picker/body.tsx";
import { FieldTrigger } from "../picker/field.tsx";
import type { PickerProps } from "../picker/index.tsx";
import { SegmentsBase } from "../picker-segments/index.tsx";
import { SliderBase } from "../slider/base.tsx";
import { HeldSwitch } from "../switch/base.tsx";
import { Text } from "../text/index.tsx";

const LIST = "@container/rules flex flex-col";
const ROW =
	"flex min-w-0 items-center rules-stacked:flex-col rules-stacked:items-stretch";
const KEPT =
	"pe-[calc(var(--spacing-control)+var(--spacing-gap))] rules-stacked:pe-0";
const TERM =
	"flex min-w-0 grow basis-0 *:grow *:min-w-0 rules-stacked:basis-auto";
const MIDDLE = "min-w-control";
const TURN = "flex rules-stacked:rotate-90";
const TAIL =
	"contents rules-stacked:flex rules-stacked:items-center rules-stacked:gap-gap";
const ADD = "flex";
const SWITCH = "flex min-w-0 items-center justify-between gap-gap";
const SWITCH_LABEL = "truncate";
const RULE =
	"flex flex-col rules-stacked:not-first:border-t rules-stacked:not-first:border-edge rules-stacked:not-first:pt-gap";
const MARK = "flex shrink-0 items-center justify-center";

/** The rules, each one row of terms. */
export interface RulesProps<V extends string | null = string> extends Closed {
	/** The rules in order, each a pair (`from`, `to`) or a condition (`field`, `operator`, `value`), with its own `onRemove` and an `id` unique in the list. */
	rules: readonly Rule<V>[];
	/** The act that adds a rule, ending the list; its `label` and `blocked` may be selections, or the whole act one. */
	add?: Offered<Act>;
}

function TermPick<V extends string | null>(
	props: Omit<PickerProps<V>, "fit" | "description"> & { fold?: boolean },
) {
	const { fold, placeholder, label, ...pick } = props;
	return (
		<HeldPick<V>
			{...pick}
			label={label}
			line="under"
			trigger={(face) => (
				<FieldTrigger
					face={face}
					label={label}
					hint={placeholder ?? label}
					fit="bar"
					fold={fold}
				/>
			)}
		/>
	);
}

function Either<V extends string | null>(props: EitherPick<V>) {
	const { label, options, value, onChange, placeholder } = props;
	const words = useWords();
	const [typing, setTyping] = useState(false);
	const marks = useMemo(() => marked(options), [options]);
	const rule = { label, focus: typing };
	if (isTyped(value))
		return (
			<HeldInput
				inline={rule}
				value={value.typed}
				onChange={(typed) => onChange({ typed })}
				placeholder={placeholder}
				act={{
					icon: "ListFilter",
					label: words.pickValue,
					onAct: () => {
						setTyping(false);
						onChange({});
					},
				}}
			/>
		);
	return (
		<TermPick
			label={label}
			options={marks}
			value={value.picked}
			onChange={(picked: V) => onChange({ picked })}
			act={{
				icon: "TextCursorInput",
				label: words.typeValue,
				onAct: () => {
					setTyping(true);
					onChange({ typed: "" });
				},
			}}
		/>
	);
}

function SwitchCell({ label, checked, onChange }: SwitchTerm) {
	return (
		<span className={SWITCH}>
			<span className={SWITCH_LABEL} aria-hidden>
				{label}
			</span>
			<HeldSwitch label={label} checked={checked} onChange={onChange} />
		</span>
	);
}

function SliderCell({ value, ...range }: SliderTerm) {
	return <SliderBase {...range} draft={useHeldDraft(value)} />;
}

function ChoiceCell<V extends string>(props: ChoiceTerm<V>) {
	return (
		<SegmentsBase<V>
			label={props.label}
			options={props.options}
			draft={useHeldDraft<V>(props.value)}
			onChange={props.onChange}
		/>
	);
}

function Term<V extends string | null>({ value }: { value: RuleValue<V> }) {
	if (value.pick) return <TermPick {...value.pick} />;
	if (value.picks) return <TermPick fold {...value.picks} />;
	if (value.on) return <SwitchCell {...value.on} />;
	if (value.amount) return <SliderCell {...value.amount} />;
	if (value.choice) return <ChoiceCell {...value.choice} />;
	return <Either {...value.either} />;
}

function RuleRow<V extends string | null>({
	rule,
	onRemove,
	arrived,
}: {
	rule: Rule<V>;
	onRemove: (() => void) | undefined;
	arrived: boolean;
}) {
	const words = useWords();
	const [fades] = useState(arrived);
	const { terms } = rule;
	const centred = cn(MARK, MIDDLE);
	let first: ReactNode;
	let middle: ReactNode;
	let last: ReactNode;
	if (terms.from) {
		first = <Term value={terms.from} />;
		middle = (
			<span
				className={cn(
					ruleArrow({ state: pairSet(terms) ? "set" : "unset" }),
					centred,
				)}
			>
				<span className={TURN}>
					<Icon name="ArrowRight" fit="meta" />
				</span>
			</span>
		);
		last = <Term value={terms.to} />;
	} else {
		first = <TermPick {...terms.field} />;
		middle = (
			<span className={centred}>
				<Text kind="meta">{terms.operator}</Text>
			</span>
		);
		last = <Term value={terms.value} />;
	}
	const said = useId();
	const remove = onRemove ? (
		<span className={MARK}>
			<Button
				glyph
				icon="X"
				label={`${words.remove} ${ruleName(terms)}`}
				onAct={onRemove}
			/>
		</span>
	) : null;
	return (
		<li className={cn(RULE, fades && BLOCK_IN)}>
			<fieldset
				aria-label={ruleName(terms)}
				aria-describedby={rule.error ? said : undefined}
				className={cn(RULE_ROW, ROW, !onRemove && KEPT)}
			>
				<span className={TERM}>{first}</span>
				{middle}
				<span className={TAIL}>
					<span className={TERM}>{last}</span>
					{remove}
				</span>
			</fieldset>
			{rule.error ? (
				<p id={said} key={rule.error} className={cn(FIELD_ERROR_LINE, FLOW_IN)}>
					{rule.error}
				</p>
			) : null}
		</li>
	);
}

/** A list of rules, each one row of terms aligned in columns: a pair maps a source to a target, a condition is a field, fixed operator words and a value. */
export function Rules<V extends string | null = string>({
	rules,
	add,
}: RulesProps<V>) {
	const arrived = useArrivals(
		rules.map((rule) => rule.id),
		true,
	);
	const rowOf = (rule: Rule<V>) => (
		<RuleRow
			rule={rule}
			onRemove={rule.onRemove}
			arrived={arrived.has(rule.id)}
		/>
	);
	const offer = useOffer<Act>(add);
	const act = offer.drawn ? (
		<ActFace act={offer.given} kind="secondary" icon="Plus" />
	) : null;
	return (
		<ul className={cn(RULES, LIST)}>
			{rules.map((rule) => (
				<Fragment key={rule.id}>{rowOf(rule)}</Fragment>
			))}
			{act ? <li className={ADD}>{act}</li> : null}
		</ul>
	);
}
