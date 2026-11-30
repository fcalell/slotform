import { cn } from "@slotform/ui-core/cn";
import type {
	EitherPick,
	Rule,
	RuleValue,
} from "@slotform/ui-core/descriptors";
import { useArrivals } from "@slotform/ui-core/react/arrive";
import { useWords } from "@slotform/ui-core/react/words";
import {
	RULE_CARD,
	RULE_ROW,
	RULES,
	ruleArrow,
} from "@slotform/ui-core/roster/rules";
import { BLOCK_IN } from "@slotform/ui-core/roster/shared";
import { isTyped, marked, pairSet, ruleName } from "@slotform/ui-core/rules";
import { Fragment, type ReactNode, useMemo, useRef, useState } from "react";
import { Icon } from "../../atoms/icon/index.tsx";
import { SheetCard } from "../../atoms/section/card.tsx";
import { type Act, wiringOf } from "../../lib/act.ts";
import type { Closed } from "../../lib/closed.ts";
import { useTouch } from "../../lib/media.ts";
import { ButtonBase } from "../button/base.tsx";
import { Button } from "../button/index.tsx";
import { HeldInput } from "../input/base.tsx";
import { HeldPick } from "../picker/body.tsx";
import { FieldTrigger } from "../picker/field.tsx";
import type { PickerProps } from "../picker/index.tsx";
import { Text } from "../text/index.tsx";

const LIST = "@container/rules flex flex-col";
const ROW =
	"flex items-center rules-stacked:flex-col rules-stacked:items-stretch rules-stacked:not-first:border-t rules-stacked:not-first:border-edge rules-stacked:not-first:pt-gap";
const KEPT =
	"pe-[calc(var(--spacing-control)+var(--spacing-gap))] rules-stacked:pe-0";
const TERM =
	"flex min-w-0 grow basis-0 *:grow *:min-w-0 rules-stacked:basis-auto";
const MIDDLE = "min-w-control";
const TURN = "flex rules-stacked:rotate-90";
const TAIL =
	"contents rules-stacked:flex rules-stacked:items-center rules-stacked:gap-gap";
const ADD = "flex";
const STACKED = "flex flex-col items-stretch";
const STACK = "flex flex-col items-start gap-gap";
const GROUP_REGION = "self-stretch";
const ADD_WRAP = "max-w-full";
const MARK = "flex shrink-0 items-center justify-center";
const LAST = "flex items-center";
const LAST_TERM = "flex min-w-0 grow *:grow *:min-w-0";

/** The rules, each one row of terms. */
export interface RulesProps<V extends string | null = string> extends Closed {
	/** The rules in order, each a pair (`from`, `to`) or a condition (`field`, `operator`, `value`), with its own `onRemove` and an `id` unique in the list. */
	rules: readonly Rule<V>[];
	/** The act that adds a rule, ending the list. */
	add?: Act;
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

function Term<V extends string | null>({ value }: { value: RuleValue<V> }) {
	if (value.pick) return <TermPick {...value.pick} />;
	if (value.picks) return <TermPick fold {...value.picks} />;
	return <Either {...value.either} />;
}

function RuleRow<V extends string | null>({
	rule,
	onRemove,
	touch,
	arrived,
}: {
	rule: Rule<V>;
	onRemove: (() => void) | undefined;
	touch: boolean;
	arrived: boolean;
}) {
	const words = useWords();
	const [fades] = useState(arrived);
	const { terms } = rule;
	const centred = cn(MARK, !touch && MIDDLE);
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
				{touch ? (
					<Icon name="ArrowDown" fit="meta" />
				) : (
					<span className={TURN}>
						<Icon name="ArrowRight" fit="meta" />
					</span>
				)}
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
	const remove = onRemove ? (
		<span data-rule-remove="" className={MARK}>
			<Button
				glyph
				icon="X"
				label={`${words.remove} ${ruleName(terms)}`}
				onAct={onRemove}
			/>
		</span>
	) : null;
	let tail: ReactNode;
	if (!touch)
		tail = (
			<span className={TAIL}>
				<span className={TERM}>{last}</span>
				{remove}
			</span>
		);
	else if (remove)
		tail = (
			<div className={cn(RULE_ROW, LAST)}>
				<span className={LAST_TERM}>{last}</span>
				{remove}
			</div>
		);
	else tail = <span>{last}</span>;
	const Row = touch ? "div" : "li";
	return (
		<Row
			role={touch ? "listitem" : undefined}
			className={cn(
				RULE_ROW,
				touch ? cn(RULE_CARD, STACKED) : cn(ROW, !onRemove && KEPT),
				fades && BLOCK_IN,
			)}
		>
			<span className={touch ? undefined : TERM}>{first}</span>
			{middle}
			{tail}
		</Row>
	);
}

/** A list of rules, each one row of terms aligned in columns: a pair maps a source to a target, a condition is a field, fixed operator words and a value. */
export function Rules<V extends string | null = string>({
	rules,
	add,
}: RulesProps<V>) {
	const touch = useTouch();
	const list = useRef<HTMLElement | null>(null);
	const hold = (element: HTMLElement | null) => {
		list.current = element;
	};
	const removable = rules.filter((rule) => rule.onRemove);
	const removeRule = (rule: Rule<V>) => () => {
		const acts = list.current?.querySelectorAll("[data-rule-remove] button");
		const at = removable.indexOf(rule);
		const next =
			acts?.[at + 1] ??
			acts?.[at - 1] ??
			list.current?.querySelector("[data-rule-add] button");
		rule.onRemove?.();
		if (next instanceof HTMLElement) next.focus();
	};
	const arrived = useArrivals(
		rules.map((rule) => rule.id),
		true,
	);
	const rowOf = (rule: Rule<V>) => (
		<RuleRow
			rule={rule}
			onRemove={rule.onRemove && removeRule(rule)}
			touch={touch}
			arrived={arrived.has(rule.id)}
		/>
	);
	const act = add ? (
		<ButtonBase
			act="secondary"
			icon="Plus"
			label={add.label}
			onAct={add.onAct}
			blocked={add.blocked}
			{...wiringOf(add)}
		/>
	) : null;
	if (touch)
		return (
			<div ref={hold} className={STACK}>
				{rules.length > 0 ? (
					// biome-ignore lint/a11y/useSemanticElements: a `ul` over the sheet's card cannot hold its `div`
					<div role="list" className={GROUP_REGION}>
						<SheetCard>
							{rules.map((rule) => (
								<Fragment key={rule.id}>{rowOf(rule)}</Fragment>
							))}
						</SheetCard>
					</div>
				) : null}
				{act ? (
					<div data-rule-add="" className={ADD_WRAP}>
						{act}
					</div>
				) : null}
			</div>
		);
	return (
		<ul ref={hold} className={cn(RULES, LIST)}>
			{rules.map((rule) => (
				<Fragment key={rule.id}>{rowOf(rule)}</Fragment>
			))}
			{act ? (
				<li data-rule-add="" className={ADD}>
					{act}
				</li>
			) : null}
		</ul>
	);
}
