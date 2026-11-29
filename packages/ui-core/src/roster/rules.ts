import { cva } from "class-variance-authority";
import type {
	MultiPick,
	Option,
	OptionGroup,
	OptionPick,
} from "./descriptors.ts";
import type { RosterEntry } from "./shared.ts";
import { matrix } from "./shared.ts";

export const rulesEntry: RosterEntry = {
	states: ["rest"],
};

export type EitherValue<V extends string | null = string> =
	| { picked?: V }
	| { typed: string };

export interface EitherPick<V extends string | null = string> {
	label: string;
	options: readonly Option<V>[] | readonly OptionGroup<V>[];
	value: EitherValue<NoInfer<V>>;
	onChange: (value: EitherValue<NoInfer<V>>) => void;
	placeholder?: string;
}

export type RuleValue<V extends string | null = string> =
	| { pick: OptionPick<V>; picks?: never; either?: never }
	| { picks: MultiPick<V>; pick?: never; either?: never }
	| { either: EitherPick<V>; pick?: never; picks?: never };

export type RuleTerms<V extends string | null = string> =
	| { from: RuleValue<V>; to: RuleValue<V>; field?: never }
	| {
			field: OptionPick<V>;
			operator: string;
			value: RuleValue<V>;
			from?: never;
	  };

export interface Rule<V extends string | null = string> {
	id: string;
	terms: RuleTerms<V>;
	onRemove?: () => void;
}

const RULE_ARROW = matrix({
	base: "",
	variants: {
		state: {
			set: "text-ink-meta",
			unset: "text-ink-disabled",
		},
	},
	defaultVariants: { state: "set" },
});
export const ruleArrow = cva(RULE_ARROW.base, RULE_ARROW);

export const RULES = "gap-y-gap";
export const RULE_ROW = "gap-gap";
export const RULE_CARD = "px-pad py-gap";
