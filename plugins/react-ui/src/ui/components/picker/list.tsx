import { Field } from "@base-ui/react/field";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cn } from "@slotform/ui-core/cn";
import type { Option } from "@slotform/ui-core/descriptors";
import {
	choose,
	chosenOf,
	type OptionChoice,
	type OptionRegions,
	optionBlocked,
	optionMeta,
	optionsOf,
} from "@slotform/ui-core/list-state";
import { groupsOf, paintedGroups } from "@slotform/ui-core/pick";
import type { Draft } from "@slotform/ui-core/react/acts";
import { useDrawn } from "@slotform/ui-core/react/arrive";
import { useOptions } from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import { isEnded } from "@slotform/ui-core/read";
import {
	OPTION_CHILDREN,
	OPTION_INDENT,
	OPTION_LINE,
	OPTION_LIST,
	OPTION_RADIO_DOT,
	OPTION_ROW,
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
import { sameBy } from "@slotform/ui-core/same-by";
import {
	memo,
	type ReactNode,
	use,
	useId,
	useMemo,
	useRef,
	useState,
} from "react";
import { MarkBadge } from "../../atoms/row/badges.tsx";
import { Leading } from "../../atoms/row/leading.tsx";
import { HeldCheckbox } from "../../atoms/switch/checkbox.tsx";
import { useHeldDraft } from "../../lib/act.ts";
import { GroupName } from "../../lib/field.ts";
import { PAINT_CONTROL, Painted } from "../../lib/paint.tsx";
import { OptionsLine } from "../../lib/read.tsx";
import { Window } from "../../lib/window.tsx";
import { GROUP_LABEL } from "./base.tsx";
import type { PickerListBody, PickerListProps } from "./index.tsx";

const LIST = "flex flex-col";
const GROUP = "flex flex-col";
const FIELDSET = "min-w-0";
const OPTION = "flex items-center";
const BLOCKED_INK = "text-ink-disabled";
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

interface OptionRowProps<V extends string> {
	option: Option<V>;
	place: number;
	size: number;
	chosen: boolean;
	one: boolean;
	rowsPaint: boolean;
	painted: boolean;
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

function OptionRowBase<V extends string>(props: OptionRowProps<V>) {
	const { option, place, size, chosen, one, rowsPaint, painted, children } =
		props;
	const words = useWords();
	const drawn = useDrawn();
	const blocked = optionBlocked(option, chosen);
	const meta = optionMeta(option, chosen);
	const recommended = !rowsPaint && option.recommended === true;
	const marked = rowsPaint
		? option.line !== undefined
		: Boolean(meta) || recommended;
	const target = { labelledBy: useId() };
	const leading = option.leading;
	const said = rowsPaint ? (
		<span className={text({ role: "meta" })}>
			<Painted role="phrase" at={place + 1} />
		</span>
	) : meta ? (
		<span
			key={blocked}
			className={cn(
				text({ role: "meta" }),
				blocked !== undefined && cn(BLOCKED_INK, FLOW_IN),
			)}
		>
			{meta}
		</span>
	) : null;
	return (
		<div className={GROUP}>
			{/* biome-ignore lint/a11y/noLabelWithoutControl: the Checkbox or the radio inside is its control */}
			<label
				inert={painted || undefined}
				className={cn(
					row(),
					OPTION_ROW,
					OPTION,
					blocked === undefined && !painted && PRESS_WASH,
					!marked && OPTION_WHOLE,
				)}
			>
				<span className={cn(OPTION_LINE, LINE)}>
					<span className={cn(lineBox({ role: "body" }), BOX_LINE)}>
						{one ? (
							<Radio.Root
								value={option.value}
								disabled={blocked !== undefined}
								aria-labelledby={target.labelledBy}
								aria-setsize={size}
								aria-posinset={place + 1}
								className={cn(
									optionRadio({
										state: chosen ? "checked" : "unchecked",
									}),
									RADIO,
									painted && PAINT_CONTROL,
								)}
							>
								<Radio.Indicator className={OPTION_RADIO_DOT} />
							</Radio.Root>
						) : (
							<Field.Root disabled={blocked !== undefined}>
								<HeldCheckbox
									target={target}
									checked={chosen}
									onChange={() => props.toggle(option.value)}
									label={option.label}
									painted={painted}
								/>
							</Field.Root>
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
					{marked ? (
						<span className={TEXT}>
							<span
								id={target.labelledBy}
								className={cn(
									text({ role: "body" }),
									blocked !== undefined && BLOCKED_INK,
								)}
							>
								{rowsPaint ? (
									<Painted role="phrase" at={place} />
								) : (
									option.label
								)}
							</span>
							{recommended ? (
								<span className={BADGE_ROW}>
									<MarkBadge
										mark={{ flag: "ThumbsUp", label: words.recommended }}
									/>
								</span>
							) : null}
							{said}
						</span>
					) : (
						<span
							id={target.labelledBy}
							className={cn(text({ role: "body" }), LABEL)}
						>
							{rowsPaint ? <Painted role="phrase" at={place} /> : option.label}
						</span>
					)}
				</span>
			</label>
			{children ? (
				<OptionChildren fade={drawn}>{children}</OptionChildren>
			) : null}
		</div>
	);
}

const OptionRow = memo(OptionRowBase, sameBy("option")) as typeof OptionRowBase;

function OptionGroupBox<V extends string>(props: {
	group: { label?: string; options: readonly Option<V>[] };
	one: boolean;
	rowsPaint: boolean;
	painted: boolean;
	chosenValues: readonly V[];
	toggle: (value: V) => void;
	children?: ReactNode;
}) {
	const { group, chosenValues } = props;
	const box = useRef<HTMLDivElement>(null);
	const first = chosenValues[0];
	const { options } = group;
	const stop = Math.max(
		options.findIndex((option) => option.value === first),
		0,
	);
	const rowAt = (place: number) => {
		const option = options[place] as Option<V>;
		const chosen = chosenValues.includes(option.value);
		return (
			<OptionRow
				key={String(option.value)}
				option={option}
				place={place}
				size={options.length}
				chosen={chosen}
				one={props.one}
				rowsPaint={props.rowsPaint}
				painted={props.painted}
				toggle={props.toggle}
			>
				{option.value === first && chosen ? props.children : undefined}
			</OptionRow>
		);
	};
	return (
		<fieldset className={cn(GROUP, FIELDSET)}>
			{group.label === undefined ? null : (
				<legend className={GROUP_LABEL}>
					{props.rowsPaint ? <Painted role="word" /> : group.label}
				</legend>
			)}
			<div ref={box} className={GROUP}>
				<Window
					count={options.length}
					keyOf={(place) => String(options[place]?.value)}
					row={rowAt}
					box={box}
					keep={props.one ? stop : undefined}
				/>
			</div>
		</fieldset>
	);
}

/** The option rows every Picker in `fit: list` renders, on the `draft` its host holds: a field hosts the draft of its options and draws a rejection in its own line. */
export function PickerListBase<V extends string = string, T = unknown>(
	props: PickerListBody<V, T> & {
		/** Names the group where no `FormField` does. */
		label?: string;
		draft: Draft<V | null | readonly V[]>;
		onChange: (next: V | V[]) => unknown;
	},
) {
	const { children, draft } = props;
	const named = use(GroupName);
	const name = named
		? { "aria-labelledby": named.labelledBy }
		: { "aria-label": props.label };
	const { drawn: given, retry } = useOptions(props.items);
	const rowsPaint = given.painted;
	const painted = rowsPaint || (draft.painted && !draft.ended);
	const one = !Array.isArray(draft.value);
	const choice = {
		value: draft.painted ? (one ? null : []) : draft.value,
		onChange: (next: V | V[]) => {
			draft.change(next, () => props.onChange(next));
		},
	} as OptionChoice<V>;
	const { option } = props;
	const items = rowsPaint ? undefined : given.value;
	const options = useMemo(
		() =>
			rowsPaint
				? paintedGroups<V>(option)
				: (props.options ??
					optionsOf(items as readonly T[], option as OptionRegions<T, V>)),
		[rowsPaint, option, props.options, items],
	);
	const latest = useRef(choice);
	latest.current = choice;
	const [toggle] = useState(() => (value: V) => choose(latest.current, value));
	const chosenValues = painted ? [] : chosenOf(choice);
	const rows = groupsOf(options).map((group, at) => (
		<OptionGroupBox<V>
			key={group.label ?? at}
			group={group}
			one={one}
			rowsPaint={rowsPaint}
			painted={painted}
			chosenValues={chosenValues}
			toggle={toggle}
		>
			{children}
		</OptionGroupBox>
	));
	const list = one ? (
		<RadioGroup<V | null>
			value={choice.value as V | null}
			onValueChange={(next) => {
				if (next !== null) choose(choice, next);
			}}
			{...name}
			className={cn(OPTION_LIST, LIST)}
		>
			{rows}
		</RadioGroup>
	) : (
		<fieldset {...name} className={cn(OPTION_LIST, LIST, FIELDSET)}>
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

/** A list that holds its own draft, as a bare one does; a rejection toasts. Outside the package's exports. */
export function HeldList<V extends string = string, T = unknown>(
	props: PickerListProps<V, T>,
) {
	const { value, onChange, label, children, ...source } = props;
	return (
		<PickerListBase<V, T>
			{...(source as PickerListBody<V, T>)}
			label={label}
			draft={useHeldDraft<V | null | readonly V[]>(value)}
			onChange={onChange as (next: V | V[]) => unknown}
		>
			{children}
		</PickerListBase>
	);
}
