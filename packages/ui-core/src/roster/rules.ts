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
	| {
			/** The option picked; unset while neither it nor a typed value is chosen. */
			picked?: V;
	  }
	| {
			/** The value typed, empty until the viewer types. */
			typed: string;
	  };

export interface EitherPick<V extends string | null = string> {
	/** What is picked, the trigger's name: a short phrase, read aloud and never drawn on the trigger. */
	label: string;
	/** The options the pick offers, flat or in groups. */
	options: readonly Option<V>[] | readonly OptionGroup<V>[];
	/** The picked option or the typed value. */
	value: EitherValue<NoInfer<V>>;
	/** Called with the new value when the viewer picks or types, or switches between the two. */
	onChange: (value: EitherValue<NoInfer<V>>) => void;
	/** The hint drawn while the typed value is empty: a short phrase that truncates. */
	placeholder?: string;
}

export type RuleValue<V extends string | null = string> =
	| {
			/** A pick of one option. */
			pick: OptionPick<V>;
			/** Not with `pick`. */
			picks?: never;
			/** Not with `pick`. */
			either?: never;
	  }
	| {
			/** A pick of several options. */
			picks: MultiPick<V>;
			/** Not with `picks`. */
			pick?: never;
			/** Not with `picks`. */
			either?: never;
	  }
	| {
			/** A picked option or a typed value in one cell. */
			either: EitherPick<V>;
			/** Not with `either`. */
			pick?: never;
			/** Not with `either`. */
			picks?: never;
	  };

export type RuleTerms<V extends string | null = string> =
	| {
			/** A pair's source term. */
			from: RuleValue<V>;
			/** A pair's target term. */
			to: RuleValue<V>;
			/** Not with `from`. */
			field?: never;
	  }
	| {
			/** A condition's field, drawn as a pick. */
			field: OptionPick<V>;
			/** The fixed words between the field and the value: a word that wraps. */
			operator: string;
			/** A condition's value term. */
			value: RuleValue<V>;
			/** Not with `field`. */
			from?: never;
	  };

export interface Rule<V extends string | null = string> {
	/** The rule's key, unique in the list. */
	id: string;
	/** The rule's terms: a pair or a condition. */
	terms: RuleTerms<V>;
	/** Draws the row's remove act and runs when it is pressed; leave it off for a rule that cannot be removed. */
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
