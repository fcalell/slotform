import { cva } from "class-variance-authority";
import type {
	MultiPick,
	Option,
	OptionGroup,
	OptionPick,
} from "./descriptors.ts";
import type { ChoiceSegment } from "./picker.ts";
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

/** A rule's term that is on or off, a switch after its label. */
export interface SwitchTerm {
	/** What it turns on (a short phrase; truncates), drawn before the switch and naming it. */
	label: string;
	/** Whether it is on. */
	checked: boolean;
	/** Hears the next value when the viewer flips it. */
	onChange: (checked: boolean) => unknown;
}

/** A rule's term that is a number along a range, a slider under its label and value. */
export interface SliderTerm {
	/** What the number is (a short phrase; truncates), drawn over the track and naming its thumb. */
	label: string;
	/** The value, between `min` and `max`. */
	value: number;
	/** Hears each value the viewer moves it to. */
	onChange: (value: number) => void;
	/** Hears the value the viewer lets go of the thumb on. */
	onCommit?: (value: number) => unknown;
	/** The value at the track's start. */
	min: number;
	/** The value at the track's end. */
	max: number;
	/** The distance between two values it can take; 1 unless set. */
	step?: number;
	/** An Intl unit identifier (`minute`, `percent`), formatted after the value in the viewer's locale. */
	unit?: string;
}

/** A rule's term that is one of a few choices, all in view as a radio group. */
export interface ChoiceTerm<V extends string = string> {
	/** What is chosen, the group's name (a short phrase; read aloud). */
	label: string;
	/** The choices in order, each a word up to the short measure. */
	options: readonly ChoiceSegment<V>[];
	/** The chosen choice's value. */
	value: NoInfer<V>;
	/** Hears the chosen value. */
	onChange: (value: NoInfer<V>) => unknown;
}

interface TermKinds<V extends string | null> {
	/** A pick of one option. */
	pick: OptionPick<V>;
	/** A pick of several options. */
	picks: MultiPick<V>;
	/** A picked option or a typed value in one cell. */
	either: EitherPick<V>;
	/** On or off. */
	on: SwitchTerm;
	/** A number along a range. */
	amount: SliderTerm;
	/** One of a few choices, all in view. */
	choice: ChoiceTerm<NonNullable<V>>;
}

type OneOf<T> = {
	[K in keyof T]: Pick<T, K> & { [O in Exclude<keyof T, K>]?: never };
}[keyof T];

/** A rule's value term: exactly one of `pick`, `picks`, `either`, `on`, `amount` or `choice`. */
export type RuleValue<V extends string | null = string> = OneOf<TermKinds<V>>;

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
	/** What is wrong with the rule as it stands (a sentence; wraps): drawn under its row, and read with the row's terms, until the rule is corrected. */
	error?: string;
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
