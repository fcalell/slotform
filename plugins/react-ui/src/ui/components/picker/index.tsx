import type {
	ChoiceSegment,
	IconLinkAct,
	LinkSegment,
	Option,
	OptionGroup,
} from "@slotform/ui-core/descriptors";
import type { OptionRegions } from "@slotform/ui-core/list-state";
import { linked } from "@slotform/ui-core/pick";
import { FieldOwned } from "@slotform/ui-core/react/field";
import type { Datum, Fielded as WithText } from "@slotform/ui-core/read";
import type { OptionText } from "@slotform/ui-core/reason";
import type { PickerFit } from "@slotform/ui-core/roster/picker";
import { type ReactElement, type ReactNode, use } from "react";
import type { IconAct } from "../../lib/act.ts";
import type { Closed } from "../../lib/closed.ts";
import type { Fielded } from "../../lib/field.ts";
import { FieldBody } from "../form-field/index.tsx";
import { HeldPicker } from "./base.tsx";
import { HeldList } from "./list.tsx";
import { HeldSegments, LinkSegments } from "./segments.tsx";

interface Shared<V extends string | null> extends Closed, Fielded {
	placeholder?: string;
	options: WithText<
		readonly Option<V>[] | readonly OptionGroup<V>[],
		OptionText
	>;
	fit?: PickerFit;
	act?: IconAct | IconLinkAct;
}

/** A pick of one option. */
export interface PickOneProps<V extends string | null = string>
	extends Shared<V> {
	/** The chosen option's value. A selection paints the trigger, inert, until its read lands and follows it until the viewer picks. Once its read ended the control stands with no value and a change says why instead. */
	value?: Datum<NoInfer<V>>;
	/** Hears the picked option's value. Return the save's promise and the viewer's value holds while it pends; a refusal puts it back, with its reason. */
	onChange: (value: NoInfer<V>) => unknown;
}

/** A pick of several options. */
export interface PickSeveralProps<V extends string | null = string>
	extends Shared<V> {
	/** The chosen options' values. A selection of them paints as a single pick, the stand-in being no array. */
	value: Datum<readonly NoInfer<V>[]>;
	/** Hears the chosen values once an option is ticked or a chip removed. Return the save's promise and the viewer's value holds while it pends; a refusal puts it back, with its reason. */
	onChange: (value: NoInfer<V>[]) => unknown;
}

/** The menu fits: a pick that applies at once, outside a form: in a toolbar, a row, a definition or a rule. */
export type PickerMenuProps<V extends string | null = string> =
	| PickOneProps<V>
	| PickSeveralProps<V>;

type OptionSource<T, V extends string> =
	| {
			options: readonly Option<V>[] | readonly OptionGroup<V>[];
			items?: never;
			option?: never;
	  }
	| {
			items: Datum<readonly T[]>;
			option: OptionRegions<T, V>;
			options?: never;
	  };

/** The options of a list and what a chosen option opens. */
export type PickerListBody<V extends string, T> = OptionSource<T, V> & {
	/** What a chosen option opens, under the first one chosen at its label's start. */
	children?: ReactNode;
};

type PickerListShape<V extends string, T> = PickerListBody<V, T> &
	Closed &
	Fielded & {
		fit: "list";
	} & (
		| { headed?: never }
		| {
				headed: true;
				description?: never;
				optional?: never;
				error?: never;
		  }
	);

/** A list of one choice: the chosen value or null, radio rows. */
export type PickerListOneProps<
	V extends string = string,
	T = unknown,
> = PickerListShape<V, T> & {
	value: Datum<NoInfer<V> | null>;
	/** Hears the option chosen. Return the save's promise and the viewer's value holds while it pends; a refusal puts it back, with its reason. */
	onChange: (value: V) => unknown;
};

/** A list of several choices: the chosen set, check rows. A selection of it paints as one choice, the stand-in being no array. */
export type PickerListSetProps<
	V extends string = string,
	T = unknown,
> = PickerListShape<V, T> & {
	value: Datum<readonly NoInfer<V>[]>;
	/** Hears the whole chosen set after a toggle. Return the save's promise and the viewer's value holds while it pends; a refusal puts it back, with its reason. */
	onChange: (value: V[]) => unknown;
};

/** The list fit: one choice or several from one list, static or from items. `V` is read off the options or the `option` map's `value`. */
export type PickerListProps<V extends string = string, T = unknown> =
	| PickerListOneProps<V, T>
	| PickerListSetProps<V, T>;

/** The segments fit over choices: a view switch over a few options, one chosen. */
export interface PickerSegmentsProps<V extends string = string>
	extends Closed,
		Fielded {
	fit: "segments";
	/** The options in order, each a word up to the short measure; the track scrolls sideways where the segments do not fit, so no label is cut for room. */
	options: readonly ChoiceSegment<V>[];
	/** The chosen option's value. A selection paints the track, inert, until its read lands and follows it until the viewer chooses. Once its read ended the control stands with no value and a change says why instead. */
	value: Datum<NoInfer<V>>;
	/** Hears the chosen option's value. Return the save's promise and the viewer's value holds while it pends; a refusal puts it back, with its reason. */
	onChange: (value: NoInfer<V>) => unknown;
}

/** The segments fit over links, the tabs of a place: each option an `href` and a label. */
export interface PickerTabsProps extends Closed {
	fit: "segments";
	options: readonly LinkSegment[];
	label?: never;
	description?: never;
	optional?: never;
	error?: never;
	value?: never;
	onChange?: never;
}

/** A Picker in any of its fits, `V` the option value type: a menu (a field box or a row's value opening a popover), a `list` of rows in the page, or `segments`. */
export type PickerProps<V extends string | null = string, T = unknown> =
	| PickerMenuProps<V>
	| PickerListProps<Extract<V, string>, T>
	| PickerSegmentsProps<Extract<V, string>>
	| PickerTabsProps;

/** The pick of a place's options. */
export function Picker<V extends string | null = string>(
	props: PickOneProps<V>,
): ReactElement;
export function Picker<V extends string | null = string>(
	props: PickSeveralProps<V>,
): ReactElement;
export function Picker<V extends string = string, T = unknown>(
	props: PickerListOneProps<V, T>,
): ReactElement;
export function Picker<V extends string = string, T = unknown>(
	props: PickerListSetProps<V, T>,
): ReactElement;
export function Picker<V extends string = string>(
	props: PickerSegmentsProps<V>,
): ReactElement;
export function Picker(props: PickerTabsProps): ReactElement;
export function Picker<V extends string | null = string, T = unknown>(
	props: PickerProps<V, T>,
) {
	const owned = use(FieldOwned);
	if (props.fit === "segments" && linked(props.options))
		return <LinkSegments options={props.options} />;
	if (
		props.fit === "list" ||
		props.fit === "segments" ||
		!props.fit ||
		props.fit === "field"
	) {
		const { label, description, optional, error, fit, headed, ...control } =
			props as Fielded & { fit?: string; headed?: true };
		if (owned || (headed && fit === "list")) {
			if (fit === "list")
				return (
					<HeldList {...(props as PickerListProps<Extract<V, string>, T>)} />
				);
			if (fit === "segments")
				return (
					<HeldSegments
						{...(props as PickerSegmentsProps<Extract<V, string>>)}
					/>
				);
		} else {
			const field = { label, description, optional, error, alone: true };
			if (fit === "list")
				return <FieldBody {...field} options={control as never} />;
			if (fit === "segments")
				return <FieldBody {...field} segments={control as never} />;
			return <FieldBody {...field} picker={control as never} />;
		}
	}
	const menu = props as PickerMenuProps<V>;
	return (
		<HeldPicker
			label={menu.label}
			placeholder={menu.placeholder}
			options={menu.options}
			fit={menu.fit}
			act={menu.act}
			value={menu.value as never}
			onChange={menu.onChange as never}
		/>
	);
}
