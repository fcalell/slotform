import { Field as Base } from "@base-ui/react/field";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cn } from "@slotform/ui-core/cn";
import type { Option, OptionGroup } from "@slotform/ui-core/descriptors";
import {
	type OptionRegions,
	optionBlocked,
	optionMeta,
	optionsOf,
	toggled,
} from "@slotform/ui-core/list-state";
import { groupsOf, paintedOptions } from "@slotform/ui-core/pick";
import type { Draft } from "@slotform/ui-core/react/acts";
import { useDrawn } from "@slotform/ui-core/react/arrive";
import { FieldOwned } from "@slotform/ui-core/react/field";
import { useOptions } from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import { type Datum, isEnded } from "@slotform/ui-core/read";
import {
	OPTION_BLOCKED,
	OPTION_CHILDREN,
	OPTION_INDENT,
	OPTION_LAYOUT,
	OPTION_LINE,
	OPTION_LIST,
	OPTION_RADIO_DOT,
	OPTION_ROW,
	OPTION_STACK,
	optionRadio,
} from "@slotform/ui-core/roster/picker";
import { row } from "@slotform/ui-core/roster/row";
import {
	BLOCK_IN,
	FLOW_IN,
	PRESS_WASH,
	text,
} from "@slotform/ui-core/roster/shared";
import { lineBox } from "@slotform/ui-core/roster/text";
import {
	type ReactElement,
	type ReactNode,
	use,
	useId,
	useMemo,
	useRef,
	useState,
} from "react";
import { useHeldDraft } from "../../../lib/act.ts";
import type { Closed } from "../../../lib/closed.ts";
import { GroupName } from "../../../lib/field.ts";
import { PAINT_CONTROL, Painted } from "../../../lib/paint.tsx";
import { OptionsLine } from "../../../lib/read.tsx";
import { Window } from "../../../lib/window.tsx";
import { MarkBadge } from "../../atoms/row/badges.tsx";
import { Leading } from "../../atoms/row/leading.tsx";
import { HeldCheckbox } from "../../atoms/switch/checkbox.tsx";
import { Field, type FieldFacts } from "../form-field/index.tsx";
import { GROUP_LABEL, type Picked } from "../picker/body.tsx";

const FIELDSET = "min-w-0";
const OPTION_WHOLE = "py-gap";
const LINE = "flex grow min-w-0 items-start";
const BOX_LINE = "flex shrink-0 items-center h-lh";
const LABEL = "min-w-0 grow";
const TEXT = "flex flex-col min-w-0 grow";
const BADGE_ROW = "flex min-w-0";
const RADIO =
	"relative inline-flex shrink-0 items-center justify-center data-disabled:border-edge data-disabled:bg-fill-disabled";
const CHILDREN = "flex";
const CHILDREN_BODY = "flex flex-col grow min-w-0";

/** The options of a list, static or from items, and what a chosen option opens. */
export type PickerListBody<V extends string, T> = (
	| {
			/** The options, flat or in labelled groups. */
			options: readonly Option<V>[] | readonly OptionGroup<V>[];
			items?: never;
			option?: never;
	  }
	| {
			/** The items the options are read from, a list or a read; while it waits the rows paint. */
			items: Datum<readonly T[]>;
			/** How an item reads as an option: its `value`, `label`, `line` and whether it is `recommended`. */
			option: OptionRegions<T, V>;
			options?: never;
	  }
) & {
	/** What a chosen option opens, under the first one chosen at its label's start. */
	children?: ReactNode;
};

type ListShape<V extends string, T> = PickerListBody<V, T> &
	Closed & {
		/** What it picks, the group's name (a short phrase; wraps). */
		label: string;
	} & (
		| {
				/** Under the list placed alone (a sentence; wraps). */
				description?: string;
				headed?: never;
		  }
		| {
				/** The list stands under a heading that names it: its label names the group for assistive tech only. */
				headed: true;
				description?: never;
		  }
	);

/** A list of one choice: the chosen value or null, radio rows. */
export type PickerListOneProps<
	V extends string = string,
	T = unknown,
> = ListShape<V, T> & {
	/** The chosen option's value, or null while none is. */
	value: Datum<NoInfer<V> | null>;
	/** Hears the option chosen. Return the save's promise and the viewer's value holds while it pends; a refusal puts it back, with its reason. */
	onChange: (value: V) => unknown;
};

/** A list of several choices: the chosen set, check rows. */
export type PickerListSetProps<
	V extends string = string,
	T = unknown,
> = ListShape<V, T> & {
	/** The chosen values. A selection of them paints as one choice, the stand-in being no array. */
	value: Datum<readonly NoInfer<V>[]>;
	/** Hears the whole chosen set after a toggle. Return the save's promise and the viewer's value holds while it pends; a refusal puts it back, with its reason. */
	onChange: (value: V[]) => unknown;
};

/** A PickerList of one choice or several, `V` read off the options or the `option` map's `value`. */
export type PickerListProps<V extends string = string, T = unknown> =
	PickerListOneProps<V, T> | PickerListSetProps<V, T>;

interface RowProps<V extends string> {
	option: Option<V>;
	place: number;
	size: number;
	chosen: boolean;
	one: boolean;
	rowsPaint: boolean;
	painted: boolean;
	disabled: boolean;
	toggle: (value: V) => void;
	children?: ReactNode;
}

function OptionChildren(props: { fade: boolean; children: ReactNode }) {
	const [fades] = useState(props.fade);
	return (
		<div className={cn(OPTION_CHILDREN, CHILDREN, fades && BLOCK_IN)}>
			<div className={cn(OPTION_INDENT, CHILDREN_BODY)}>{props.children}</div>
		</div>
	);
}

function OptionRow<V extends string>(props: RowProps<V>) {
	const { option, place, size, chosen, one, rowsPaint, painted, children } =
		props;
	const words = useWords();
	const drawn = useDrawn();
	const labelledBy = useId();
	const blocked = optionBlocked(option, chosen);
	const inert = props.disabled || blocked !== undefined;
	const meta = optionMeta(option, chosen);
	const recommended = !rowsPaint && option.recommended === true;
	const marked = rowsPaint
		? option.line !== undefined
		: Boolean(meta) || recommended;
	const leading = option.leading;
	const name = rowsPaint ? <Painted role="phrase" at={place} /> : option.label;
	const metaLine = meta ? (
		<span
			key={blocked}
			className={cn(
				text({ role: "meta" }),
				blocked !== undefined && cn(OPTION_BLOCKED, FLOW_IN),
			)}
		>
			{meta}
		</span>
	) : null;
	const said = rowsPaint ? (
		<span className={text({ role: "meta" })}>
			<Painted role="phrase" at={place + 1} />
		</span>
	) : (
		metaLine
	);
	const badge = recommended ? (
		<span className={BADGE_ROW}>
			<MarkBadge mark={{ flag: "ThumbsUp", label: words.recommended }} />
		</span>
	) : null;
	const lines = marked ? (
		<span className={TEXT}>
			<span
				id={labelledBy}
				className={cn(text({ role: "body" }), inert && OPTION_BLOCKED)}
			>
				{name}
			</span>
			{badge}
			{said}
		</span>
	) : (
		<span id={labelledBy} className={cn(text({ role: "body" }), LABEL)}>
			{name}
		</span>
	);
	return (
		<div className={OPTION_STACK}>
			{/* biome-ignore lint/a11y/noLabelWithoutControl: the Checkbox or the radio inside is its control */}
			<label
				inert={painted || undefined}
				className={cn(
					row(),
					OPTION_ROW,
					OPTION_LAYOUT,
					!inert && !painted && PRESS_WASH,
					!marked && OPTION_WHOLE,
				)}
			>
				<span className={cn(OPTION_LINE, LINE)}>
					<span className={cn(lineBox({ role: "body" }), BOX_LINE)}>
						{one ? (
							<Radio.Root
								value={option.value}
								disabled={inert}
								aria-labelledby={labelledBy}
								aria-setsize={size}
								aria-posinset={place + 1}
								className={cn(
									optionRadio({ state: chosen ? "checked" : "unchecked" }),
									RADIO,
									painted && PAINT_CONTROL,
								)}
							>
								<Radio.Indicator className={OPTION_RADIO_DOT} />
							</Radio.Root>
						) : (
							<Base.Root disabled={inert}>
								<HeldCheckbox
									target={{ labelledBy }}
									checked={chosen}
									onChange={() => props.toggle(option.value)}
									label={option.label}
									painted={painted}
								/>
							</Base.Root>
						)}
					</span>
					{leading ? (
						<span className={cn(lineBox({ role: "body" }), BOX_LINE)}>
							<Leading
								leading={leading}
								named={option.label}
								painted={rowsPaint}
							/>
						</span>
					) : null}
					{lines}
				</span>
			</label>
			{children ? (
				<OptionChildren fade={drawn}>{children}</OptionChildren>
			) : null}
		</div>
	);
}

function OptionGroupBox<V extends string>(props: {
	group: { label?: string; options: readonly Option<V>[] };
	one: boolean;
	rowsPaint: boolean;
	painted: boolean;
	disabled: boolean;
	chosen: readonly V[];
	toggle: (value: V) => void;
	children?: ReactNode;
}) {
	const { group, chosen } = props;
	const box = useRef<HTMLDivElement>(null);
	const first = chosen[0];
	const { options } = group;
	const stop = Math.max(
		options.findIndex((option) => option.value === first),
		0,
	);
	return (
		<fieldset className={cn(OPTION_STACK, FIELDSET)}>
			{group.label === undefined ? null : (
				<legend className={GROUP_LABEL}>{group.label}</legend>
			)}
			<div ref={box} className={OPTION_STACK}>
				<Window
					count={options.length}
					keyOf={(place) => String(options[place]?.value)}
					row={(place) => {
						const option = options[place] as Option<V>;
						const held = chosen.includes(option.value);
						return (
							<OptionRow
								key={option.value}
								option={option}
								place={place}
								size={options.length}
								chosen={held}
								one={props.one}
								rowsPaint={props.rowsPaint}
								painted={props.painted}
								disabled={props.disabled}
								toggle={props.toggle}
							>
								{option.value === first && held ? props.children : undefined}
							</OptionRow>
						);
					}}
					box={box}
					keep={props.one ? stop : undefined}
				/>
			</div>
		</fieldset>
	);
}

/** The option rows on the `draft` their host holds: a field hosts the draft and draws a rejection in its own line. Outside the package's exports. */
export function PickerListBase<V extends string = string, T = unknown>(
	props: PickerListBody<V, T> & {
		label: string;
		disabled?: boolean;
		draft: Draft<V | null | readonly V[]>;
		onChange: Picked<V>["onChange"];
	},
) {
	const { children, draft, option } = props;
	const named = use(GroupName);
	const name = named
		? {
				"aria-labelledby": named.labelledBy,
				"aria-describedby": named.describedBy,
			}
		: { "aria-label": props.label };
	const { drawn: given, retry } = useOptions(props.items);
	const rowsPaint = given.painted;
	const painted = rowsPaint || (draft.painted && !draft.ended);
	const held = draft.painted ? undefined : draft.value;
	const one = !Array.isArray(draft.value);
	const none: readonly V[] = [];
	const chosen = none.concat(held ?? []);
	const items = rowsPaint ? undefined : given.value;
	const options = useMemo(() => {
		if (rowsPaint) return paintedOptions<V>();
		if (props.options) return props.options;
		return items && option ? optionsOf(items, option) : [];
	}, [rowsPaint, option, props.options, items]);
	const save = props.onChange as (next: V | V[]) => unknown;
	const change = (next: V | V[]) => draft.change(next, () => save(next));
	const toggle = (value: V) => {
		if (!one) change(toggled(chosen, value));
		else if (held !== value) change(value);
	};
	const rows = groupsOf(options).map((group, at) => (
		<OptionGroupBox<V>
			key={group.label ?? at}
			group={group}
			one={one}
			rowsPaint={rowsPaint}
			painted={painted}
			disabled={props.disabled === true}
			chosen={painted ? [] : chosen}
			toggle={toggle}
		>
			{children}
		</OptionGroupBox>
	));
	const list = one ? (
		<RadioGroup<V | null>
			aria-invalid={named?.invalid || undefined}
			value={chosen[0] ?? null}
			onValueChange={(next) => {
				if (next !== null) toggle(next);
			}}
			{...name}
			className={cn(OPTION_LIST, OPTION_STACK)}
		>
			{rows}
		</RadioGroup>
	) : (
		<fieldset {...name} className={cn(OPTION_LIST, OPTION_STACK, FIELDSET)}>
			{rows}
		</fieldset>
	);
	const lone = given.painted && isEnded(given.phase);
	return (
		<>
			{lone ? null : list}
			<OptionsLine drawn={given} retry={retry} lone={lone} />
		</>
	);
}

type Listing<V extends string, T> = PickerListBody<V, T> & {
	value: Datum<V | null | readonly V[]>;
	onChange: Picked<V>["onChange"];
};

/** A list in its field, the label naming its group of rows, the field hosting its draft. Outside the package's exports. */
export function ListField<V extends string = string, T = unknown>({
	field,
	value,
	...body
}: Listing<V, T> & { field: FieldFacts }) {
	return (
		<Field<V | null | readonly V[]> {...field} saved={value} layout="group">
			{({ draft, label, disabled }) => (
				<PickerListBase<V, T>
					{...body}
					label={label}
					disabled={disabled}
					draft={draft}
				/>
			)}
		</Field>
	);
}

/** The options standing in the page as radio rows (one) or check rows (several); alone it stands under its label, `headed` under the heading that names it, in a form field it fills the value. */
export function PickerList<V extends string = string, T = unknown>(
	props: PickerListOneProps<V, T>,
): ReactElement;
export function PickerList<V extends string = string, T = unknown>(
	props: PickerListSetProps<V, T>,
): ReactElement;
export function PickerList<V extends string = string, T = unknown>(
	props: PickerListProps<V, T>,
) {
	const owned = use(FieldOwned);
	const { label, description, headed, value, onChange, ...body } = props;
	if (!owned && !headed)
		return (
			<ListField<V, T>
				field={{ label, description, alone: true }}
				{...body}
				value={value}
				onChange={onChange}
			/>
		);
	return (
		<HeldList<V, T> {...body} label={label} value={value} onChange={onChange} />
	);
}

function HeldList<V extends string, T>(
	props: Listing<V, T> & { label: string },
) {
	const { value, ...body } = props;
	return (
		<PickerListBase<V, T>
			{...body}
			draft={useHeldDraft<V | null | readonly V[]>(value)}
		/>
	);
}
