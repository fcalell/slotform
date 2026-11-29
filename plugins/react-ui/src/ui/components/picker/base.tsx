import { Combobox } from "@base-ui/react/combobox";
import { Dialog } from "@base-ui/react/dialog";
import { Select } from "@base-ui/react/select";
import { cn } from "@slotform/ui-core/cn";
import type { IconLinkAct, Option } from "@slotform/ui-core/descriptors";
import {
	optionBlocked,
	optionLeading,
	optionMeta,
	toggled,
} from "@slotform/ui-core/list-state";
import {
	type Grouped,
	groupsOf,
	type OptionRow,
	optionRows,
	type PickOptions,
	pickCurrent,
	SEARCH_PAST,
	type Several,
} from "@slotform/ui-core/pick";
import type { Acting, Draft } from "@slotform/ui-core/react/acts";
import { useOptions } from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import { isEnded } from "@slotform/ui-core/read";
import {
	FIELD_GLYPH,
	FIELD_PLACEHOLDER,
	field,
	fieldValue,
} from "@slotform/ui-core/roster/input";
import {
	ITEM_FACT_HIT,
	ITEM_PILL,
	ITEM_PILL_ACT,
	ITEM_PILL_GLYPH,
} from "@slotform/ui-core/roster/item-header";
import {
	CHIPS_RUN,
	CHIPS_TRIGGER,
	FIELD_QUIET,
	HAIRLINE,
	ITEM_PILL_HEAD,
	ITEM_PILL_HIT,
	ITEM_PILL_STATE_ACT,
	OPTION_GROUP_LABEL,
	OPTION_ROW,
	PICKER_EMPTY,
	PICKER_PILL,
	PICKER_POPOVER,
	PICKER_VALUE,
	type PickerFit,
	picker,
	WORD_ACT,
} from "@slotform/ui-core/roster/picker";
import { ROW_LEADING, row } from "@slotform/ui-core/roster/row";
import {
	LAYER_POPOVER,
	POPOVER,
	PRESS_WASH,
	text,
} from "@slotform/ui-core/roster/shared";
import { STATE_CHIP_LABEL, stateChip } from "@slotform/ui-core/roster/status";
import { textStrong } from "@slotform/ui-core/roster/text";
import { nounOf } from "@slotform/ui-core/rules";
import type { Tone } from "@slotform/ui-core/tokens";
import { VIRTUAL_FROM } from "@slotform/ui-core/window";
import {
	type ComponentProps,
	memo,
	type ReactElement,
	type ReactNode,
	type RefObject,
	use,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { Named } from "../../atoms/button/glyph.tsx";
import { Icon } from "../../atoms/icon/index.tsx";
import { StatusBase } from "../../atoms/status/base.tsx";
import { StatusDot } from "../../atoms/status/dot.tsx";
import { Turn } from "../../atoms/turn.tsx";
import type { IconAct } from "../../lib/act.ts";
import { useAct, useHeldDraft } from "../../lib/act.ts";
import { CHIP_LINES } from "../../lib/chip-lines.ts";
import { expandedTrigger, rememberOpener } from "../../lib/focus.ts";
import { useQuietGuards } from "../../lib/guards.ts";
import { spacing } from "../../lib/measure.ts";
import { useTouch } from "../../lib/media.ts";
import { follow } from "../../lib/navigate.ts";
import { PAINT_CONTROL_HIDDEN } from "../../lib/paint.tsx";
import { PortalContainer } from "../../lib/portal.ts";
import { OptionsLine } from "../../lib/read.tsx";
import { Scroller, useScroller, Window } from "../../lib/window.tsx";
import { Avatar } from "../avatar/index.tsx";
import { Chip } from "../chip/index.tsx";
import { BOX_DISABLED, BOX_HOVER } from "../input/base.tsx";
import { Input } from "../input/index.tsx";
import { SheetHead } from "../sheet/head.tsx";
import { SheetLayer } from "../sheet/layer.tsx";
import type {
	PickerMenuProps,
	PickOneProps,
	PickSeveralProps,
} from "./index.tsx";

const FIELD_TRIGGER =
	"flex min-w-0 max-w-full items-center text-start focus-visible:outline-offset-(--focus-ring-edge-offset)";
const FIELD_OPEN =
	"in-data-[modality=keyboard]:outline-2 outline-offset-(--focus-ring-edge-offset) outline-ring";
const OPEN_EDGE = "border-accent";
const FIELD_VALUE = "min-w-0 grow truncate";
const SEVERAL_BOX = "flex items-stretch min-w-0";
const SEVERAL_RUN = "flex items-center gap-gap min-w-0";
const WRAPS = "flex-wrap";
const FOLDED = "flex min-w-0 grow items-center";
const SEVERAL_TRIGGER =
	"flex grow shrink-0 items-center justify-end min-w-target max-w-full text-start";
const ROW_TRIGGER = cn(
	"relative inline-flex min-w-0 min-h-control max-w-[calc(100%+var(--spacing-gap))] self-center items-center -me-gap",
	PRESS_WASH,
);
const ROW_OPEN = "bg-wash-press text-ink-body";
const ROW_VALUE = "truncate";
const PILL_HIT = "inline-flex items-center min-w-0 max-w-full";
const PILL_BOX = "inline-flex items-center min-w-0 max-w-full";
const PILL_VALUE = "truncate text-ink-body";
const PILL_STATE_VALUE = "truncate";
const PILL_CHEVRON = "flex shrink-0";
const PILL_OPEN = "bg-wash-press";
const PILL_STATE_OPEN = "border-current";
const POPUP = "flex flex-col max-h-(--available-height) min-w-(--anchor-width)";
const POSITIONER = "z-(--layer-popover)";
const LIST = "flex flex-col gap-gap min-h-0 overflow-y-auto overscroll-contain";
const GROUP = "flex flex-col";
const OPTION = "flex items-center";
const PRESS = "active:bg-wash-press";
const OPTION_NO_FOCUS = "outline-none";
const KEYBOARD_RING = "outline-2 -outline-offset-2 outline-ring";
const OPTION_BUTTON = "text-start focus-visible:-outline-offset-2";
const OPTION_FOCUS_WASH = "focus-visible:bg-wash-hover";
const OPTION_TEXT = "flex flex-col min-w-0 grow";
const LINE = "truncate";
const BLOCKED_INK = "text-ink-disabled";
const TICK = "flex shrink-0 text-ink-body";
const LEADING = "flex shrink-0 items-center justify-center";
const CHIP_AFTER = "flex shrink-0 max-w-measure-short";
const SEARCH = "flex grow items-center";
const SEARCH_VALUE =
	"min-w-0 grow truncate outline-none placeholder:text-ink-meta";
const SEARCH_REGION = "flex px-pad";
const SHEET_ROWS = "flex flex-col gap-gap pt-gap pb-pad min-h-0";
const LISTBOX = "flex flex-col min-h-0 overflow-y-auto overscroll-contain";
const ACT_REGION = "flex flex-col border-t pt-gap";
const ACT_ROW = cn(
	"flex items-center text-start",
	PRESS_WASH,
	"focus-visible:-outline-offset-2",
);
const ACT_GLYPH = "flex shrink-0 text-ink-meta";

const NO_MATCHES = "flex items-center";

type Handed = ComponentProps<"button">;

type Drawn<V extends string | null> = Omit<
	PickerMenuProps<V>,
	"value" | "onChange" | "options"
> &
	(
		| { value?: V; onChange: (value: V) => void }
		| { value: readonly V[]; onChange: (value: V[]) => void }
	);

function isSeveral<V extends string | null>(
	props: Drawn<V>,
): props is Drawn<V> & Several<V> {
	return Array.isArray(props.value);
}

const inValue = <V extends string | null>(
	several: Several<V> | undefined,
	value: V | undefined,
	one: V,
) => (several ? several.value.includes(one) : one === value);

const optionLook = (blocked: string | undefined, highlighted = false) =>
	cn(
		row({
			state: highlighted && blocked === undefined ? "highlighted" : "rest",
		}),
		OPTION_ROW,
		OPTION,
		blocked === undefined && PRESS,
	);

function OptionText(props: { option: Option<string | null>; chosen: boolean }) {
	const { option } = props;
	const blocked = optionBlocked(option, props.chosen);
	const meta = optionMeta(option, props.chosen);
	const lead = optionLeading(option);
	return (
		<>
			{lead.icon ? (
				<span className={cn(ROW_LEADING, LEADING)}>
					<Icon name={lead.icon} />
				</span>
			) : null}
			{lead.tone ? <StatusDot tone={lead.tone} /> : null}
			{lead.avatar ? (
				<Avatar name={lead.avatar.name} src={lead.avatar.src} />
			) : null}
			<span className={OPTION_TEXT}>
				<span
					className={cn(
						text({ role: "body" }),
						option.value === null && PICKER_EMPTY,
						LINE,
						blocked !== undefined && BLOCKED_INK,
					)}
				>
					{option.label}
				</span>
				{meta ? (
					<span
						className={cn(
							text({ role: "meta" }),
							LINE,
							blocked !== undefined && BLOCKED_INK,
						)}
					>
						{meta}
					</span>
				) : null}
			</span>
			{option.chip ? (
				<span className={CHIP_AFTER}>
					<Chip {...option.chip} />
				</span>
			) : null}
		</>
	);
}

function PickAct(props: {
	act: IconAct | IconLinkAct;
	acting: Acting<true>;
	done: () => void;
	onFocus?: () => void;
}) {
	const { act, acting } = props;
	const look = cn(row(), OPTION_ROW, ACT_ROW);
	const face = (
		<>
			<span className={ACT_GLYPH}>
				<Icon name={act.icon} />
			</span>
			<span className={cn(text({ role: "body" }), LINE)}>{act.label}</span>
		</>
	);
	return (
		<div className={cn(HAIRLINE, ACT_REGION)}>
			{"href" in act && act.blocked === undefined ? (
				<a
					href={act.href}
					onFocus={props.onFocus}
					onClick={(event) => {
						rememberOpener(expandedTrigger());
						props.done();
						follow(event);
					}}
					className={look}
				>
					{face}
				</a>
			) : (
				<button
					type="button"
					onFocus={props.onFocus}
					aria-disabled={act.blocked !== undefined || undefined}
					onClick={() => {
						if (act.blocked !== undefined) return;
						rememberOpener(expandedTrigger());
						props.done();
						acting.attempt(true, act);
					}}
					className={look}
				>
					{face}
				</button>
			)}
		</div>
	);
}

function NoMatches(props: { children: ReactNode }) {
	return (
		<div className={cn(row(), OPTION_ROW, text({ role: "meta" }), NO_MATCHES)}>
			{props.children}
		</div>
	);
}

/** A group's label over its options, in every list a pick draws. Outside the package's exports. */
export const GROUP_LABEL = cn(
	OPTION_GROUP_LABEL,
	text({ role: "meta" }),
	textStrong({ role: "meta" }),
);

function GroupLabel(props: ComponentProps<"div">) {
	return <div {...props} className={GROUP_LABEL} />;
}

interface Composed {
	fit?: PickerFit | "fact";
	drawn?: (handed: Handed, open: boolean) => ReactElement;
	tabIndex?: -1;
	painted?: boolean;
	term?: boolean;
	fold?: boolean;
	state?: Tone;
	opens?: {
		open: boolean;
		set: (open: boolean) => void;
		from?: HTMLElement;
	};
	form?: { invalid: boolean; disabled: boolean };
}

function viewerPicked<V extends string | null>(
	flat: readonly Option<V>[],
	held: V | readonly V[] | undefined,
	next: V | readonly V[],
): boolean {
	const holds = (value: V) => flat.some((option) => option.value === value);
	if (!isSet(next)) return holds(next);
	const before = isSet(held) ? held : [];
	const changed = [
		...next.filter((value) => !before.includes(value)),
		...before.filter((value) => !next.includes(value)),
	];
	const [only] = changed;
	return changed.length === 1 && only !== undefined && holds(only);
}

export const isSet = <V,>(
	value: V | readonly V[] | undefined,
): value is readonly V[] => Array.isArray(value);

/** What a pick's options read draws and its retry (`useOptions`), which a host holds. */
export type Listed<V extends string | null> = ReturnType<
	typeof useOptions<PickOptions<V>>
>;

type Hosted<V extends string | null> = Omit<
	PickerMenuProps<V>,
	"value" | "onChange" | "fit"
> & {
	draft: Draft<V | readonly V[] | undefined>;
	onChange: (next: V | V[]) => unknown;
} & Composed;

/** The trigger and list every Picker renders, on the `draft` its host holds and the read of its `options`: a field hosts the draft of its picker and draws a rejection in its own line. Outside the package's exports. */
export function PickerBase<V extends string | null = string>(given: Hosted<V>) {
	const { options, ...rest } = given;
	return <PickerView<V> {...rest} listed={useOptions(options)} />;
}

/** A Picker over options its host reads (`listed`). Waiting options paint the trigger, and ended ones say so in a line under it. Outside the package's exports. */
export function PickerView<V extends string | null = string>(
	given: Omit<Hosted<V>, "options"> & { listed: Listed<V> },
) {
	const { draft } = given;
	const { drawn: waiting, retry } = given.listed;
	const options: PickOptions<V> = waiting.painted ? [] : waiting.value;
	const groups = groupsOf(options);
	const flat = groups.flatMap((group) => group.options);
	const ended = draft.ended;
	const painted = given.painted || (draft.painted && !ended) || waiting.painted;
	const props = {
		...given,
		value: draft.painted ? undefined : draft.value,
		onChange: (next: V | V[]) => {
			if (!viewerPicked(flat, draft.value, next)) return;
			draft.change(next, () => given.onChange(next));
		},
	} as Drawn<V>;
	const { label, placeholder, fit: placed = "field", act, drawn, fold } = given;
	const fact = placed === "fact";
	const fit = fact ? "row" : placed;
	const { form } = given;
	const acting = useAct("toast");
	const words = useWords();
	const hint =
		placeholder ?? (form ? undefined : fit === "row" ? words.choose : label);
	const fieldBox = field({
		state: form?.invalid ? "error" : "rest",
	});
	const states = form?.disabled ? BOX_DISABLED : !form?.invalid && BOX_HOVER;
	const several = isSeveral(props) ? props : undefined;
	const value = isSeveral(props) ? undefined : props.value;
	const set = several?.value;
	const quiet =
		fit === "bar" &&
		(several
			? (set?.length ?? 0) === 0
			: value === null || value === undefined);
	const touch = useTouch();
	const box = useRef<HTMLDivElement>(null);
	const run = useRef<HTMLDivElement>(null);
	const [opened, setOpened] = useState(false);
	const open = given.opens?.open ?? opened;
	const setOpenState = given.opens?.set ?? setOpened;
	const setOpen = (next: boolean) => {
		if (ended && next) {
			draft.change(undefined);
			return;
		}
		setOpenState(next);
	};
	const current = pickCurrent(flat, value, several !== undefined);
	const many = flat.length > SEARCH_PAST;
	const [searching, setSearching] = useState(many);
	if (!open && searching !== many) setSearching(many);
	const chosen = (set ?? []).flatMap(
		(one) => flat.find((option) => option.value === one) ?? [],
	);
	const pick = (next: V) => {
		if (isSeveral(props)) {
			props.onChange(toggled(props.value, next));
			return;
		}
		setOpen(false);
		props.onChange(next);
	};
	const folded = fold === true && chosen.length > 1;
	const count = `${chosen.length} ${nounOf(label)}`;
	const shownWords = () => {
		if (!several)
			return current
				? `${current.label}${current.chip ? ` ${current.chip.label}` : ""}`
				: hint;
		if (chosen.length === 0) return hint ?? words.none;
		return folded ? count : undefined;
	};
	const shown = shownWords();
	const labelled =
		shown === undefined || shown === label ? label : `${label}, ${shown}`;
	const named = fit === "pill" ? (shown ?? label) : labelled;
	const leads = optionLeading(current);
	const glyph = leads.icon ? (
		<Icon
			name={leads.icon}
			fit={fit === "row" || fit === "pill" ? "meta" : "control"}
		/>
	) : null;
	const status = leads.tone ? (
		<StatusBase tone={leads.tone} label={current?.label} />
	) : null;
	const kind = current?.chip ? (
		<span className={CHIP_AFTER}>
			<Chip {...current.chip} />
		</span>
	) : null;
	const unset = current === undefined;
	const rowValue = (
		<span className={cn(PICKER_VALUE, ROW_VALUE, unset && FIELD_PLACEHOLDER)}>
			{current?.label ?? hint}
		</span>
	);
	const toolbar = fit === "bar" && !given.term;
	const lead = (option: Option<V>) =>
		toolbar ? labelThenValue(label, option) : option.label;
	const fieldShown = (
		<span
			className={cn(
				fieldValue({ kind: "text" }),
				current?.value === null && PICKER_EMPTY,
				unset && FIELD_PLACEHOLDER,
				FIELD_VALUE,
			)}
		>
			{status ?? (current ? lead(current) : hint)}
		</span>
	);
	const removeChip = (picks: Several<V>, option: Option<V>, at: number) => {
		const chips = run.current?.children;
		const near = chips?.[at + 1] ?? chips?.[at - 1];
		const next = near?.querySelector("button") ?? box.current?.lastElementChild;
		picks.onChange(toggled(picks.value, option.value));
		if (next instanceof HTMLElement) next.focus();
	};
	const severalBox = (handed: Handed, picks: Several<V>) => (
		<div
			ref={box}
			className={cn(
				fieldBox,
				picker({}),
				FIELD_GLYPH,
				SEVERAL_BOX,
				quiet && !open && FIELD_QUIET,
				open && FIELD_OPEN,
				open && !form?.invalid && OPEN_EDGE,
				states,
				painted && PAINT_CONTROL_HIDDEN,
			)}
			inert={painted || form?.disabled || undefined}
			aria-disabled={ended || undefined}
		>
			{chosen.length > 0 && !folded ? (
				<div
					ref={run}
					className={cn(CHIPS_RUN, SEVERAL_RUN, !fold && cn(WRAPS, CHIP_LINES))}
				>
					{chosen.map((option, at) => (
						<Chip
							key={String(option.value)}
							family="neutral"
							label={option.label}
							onRemove={() => removeChip(picks, option, at)}
						/>
					))}
				</div>
			) : null}
			<button
				{...handed}
				type="button"
				aria-label={named}
				className={cn(CHIPS_TRIGGER, SEVERAL_TRIGGER)}
			>
				{folded ? (
					<span className={cn(FOLDED, CHIPS_RUN)}>
						<Chip family="neutral" label={count} />
					</span>
				) : null}
				{chosen.length === 0 ? (
					<span
						className={cn(
							fieldValue({ kind: "text" }),
							FIELD_PLACEHOLDER,
							FIELD_VALUE,
						)}
					>
						{shown}
					</span>
				) : null}
				<Turn name="ChevronDown" fit="control" turned={open} by="half" />
			</button>
		</div>
	);
	const stateful = leads.tone;
	const compact = !fact;
	const pill = (handed: Handed) => (
		<button
			{...handed}
			type="button"
			aria-label={named}
			tabIndex={given.tabIndex ?? handed.tabIndex}
			disabled={form?.disabled}
			inert={painted || undefined}
			aria-disabled={ended || undefined}
			className={cn(compact ? ITEM_PILL_HIT : ITEM_FACT_HIT, PILL_HIT)}
		>
			<span
				className={cn(
					text({ role: "caption" }),
					stateful
						? cn(
								stateChip({ tone: stateful }),
								ITEM_PILL_STATE_ACT,
								open && PILL_STATE_OPEN,
							)
						: cn(ITEM_PILL, ITEM_PILL_ACT, open && PILL_OPEN),
					fact && ITEM_PILL_HEAD,
					PILL_BOX,
					painted && PAINT_CONTROL_HIDDEN,
				)}
			>
				{stateful ? <StatusDot tone={stateful} /> : null}
				{glyph}
				<span
					className={
						stateful
							? cn(STATE_CHIP_LABEL, PILL_STATE_VALUE)
							: cn(PILL_VALUE, unset && FIELD_PLACEHOLDER)
					}
				>
					{current?.label ?? hint}
				</span>
				<span className={stateful ? PILL_CHEVRON : ITEM_PILL_GLYPH}>
					<Turn name="ChevronDown" fit="meta" turned={open} by="half" />
				</span>
			</span>
		</button>
	);
	const button = (handed: Handed) => (
		<button
			{...handed}
			type="button"
			aria-label={named}
			tabIndex={given.tabIndex ?? handed.tabIndex}
			disabled={form?.disabled}
			inert={painted || undefined}
			aria-disabled={ended || undefined}
			className={cn(
				fit === "row"
					? cn(WORD_ACT, picker({ fit }), ROW_TRIGGER, open && ROW_OPEN)
					: cn(
							fieldBox,
							picker({ fit }),
							fit !== "pill" && FIELD_GLYPH,
							FIELD_TRIGGER,
							quiet && !open && FIELD_QUIET,
							open && FIELD_OPEN,
							open && !form?.invalid && OPEN_EDGE,
							fit === "pill" ? PICKER_PILL : states,
						),
				painted && PAINT_CONTROL_HIDDEN,
			)}
		>
			{fit === "pill" && given.state ? <StatusDot tone={given.state} /> : null}
			{glyph}
			{fit === "row" ? rowValue : fieldShown}
			{kind}
			<Turn
				name="ChevronDown"
				fit={fit === "row" || fit === "pill" ? "meta" : "control"}
				turned={open}
				by="half"
			/>
		</button>
	);
	const own = (handed: Handed) =>
		several ? (
			severalBox(handed, several)
		) : fit === "row" && (fact || stateful) ? (
			pill(handed)
		) : fit === "pill" ? (
			<Named label={named}>{button(handed)}</Named>
		) : (
			button(handed)
		);
	const trigger = drawn ? (handed: Handed) => drawn(handed, open) : own;
	const view = touch ? (
		<PickSheet
			label={label}
			groups={groups}
			value={value}
			several={several}
			searching={searching}
			open={open}
			setOpen={setOpen}
			pick={pick}
			trigger={trigger}
			act={act}
			acting={acting}
		/>
	) : searching ? (
		<PickSearch
			label={label}
			groups={groups}
			current={current}
			several={several}
			anchor={several ? box : undefined}
			from={given.opens?.from}
			chosen={chosen}
			open={open}
			setOpen={setOpen}
			pick={pick}
			trigger={trigger}
			act={act}
			acting={acting}
		/>
	) : (
		<PickList
			label={label}
			groups={groups}
			value={value}
			several={several}
			anchor={several ? box : undefined}
			from={given.opens?.from}
			open={open}
			setOpen={setOpen}
			pick={pick}
			trigger={trigger}
			act={act}
			acting={acting}
		/>
	);
	const lone =
		fit === "field" &&
		form !== undefined &&
		waiting.painted &&
		isEnded(waiting.phase);
	return (
		<>
			{lone ? null : view}
			{fit === "row" ? null : (
				<OptionsLine
					drawn={waiting}
					retry={retry}
					compact={fit === "pill"}
					lone={lone}
				/>
			)}
		</>
	);
}

export function labelThenValue<V extends string | null>(
	label: string,
	option: Option<V>,
): string {
	return option.value === null ? label : `${label}: ${option.label}`;
}

/** A bare pick's own draft of its `value` and its `onChange`, in the one shape `PickerBase` takes for a pick of one or several. Outside the package's exports. */
export function useHeldPick<V extends string | null>(
	value: PickerMenuProps<V>["value"],
	onChange: PickerMenuProps<V>["onChange"],
) {
	return {
		draft: useHeldDraft<V | readonly V[] | undefined>(value),
		onChange: onChange as (next: V | V[]) => unknown,
	};
}

/** A Picker that holds its own draft, as a bare one and a row's pick do; a rejection toasts. Outside the package's exports. */
export function HeldPicker<V extends string | null = string>(
	props: Omit<PickOneProps<V>, "fit"> & Composed,
): ReactElement;
export function HeldPicker<V extends string | null = string>(
	props: Omit<PickSeveralProps<V>, "fit"> & Composed,
): ReactElement;
export function HeldPicker<V extends string | null = string>(
	props: Omit<PickerMenuProps<V>, "fit"> & Composed,
): ReactElement;
export function HeldPicker<V extends string | null = string>(
	props: Omit<PickerMenuProps<V>, "fit"> & Composed,
) {
	const { value, onChange, label, placeholder, options, fit, act } = props;
	const held = useHeldPick<V>(value, onChange);
	return (
		<PickerBase<V>
			draft={held.draft}
			onChange={held.onChange}
			label={label}
			placeholder={placeholder}
			options={options}
			fit={fit}
			act={act}
			tabIndex={props.tabIndex}
			painted={props.painted}
			drawn={props.drawn}
			fold={props.fold}
			term={props.term}
			state={props.state}
			opens={props.opens}
		/>
	);
}

function useKeyed(trigger: PickParts<string | null>["trigger"]) {
	const [keyed, setKeyed] = useState(false);
	const [landed, setLanded] = useState(false);
	const keys = () => setKeyed(true);
	const pointer = () => {
		setKeyed(false);
		setLanded(false);
	};
	return {
		keyed,
		landed,
		input: { onKeyDown: () => setLanded(true) },
		trigger: (handed: Handed) =>
			trigger({
				...handed,
				onKeyDown: (event) => {
					keys();
					handed.onKeyDown?.(event);
				},
				onPointerDown: (event) => {
					pointer();
					handed.onPointerDown?.(event);
				},
			}),
		popup: { onKeyDown: keys, onPointerMove: pointer },
		leave: pointer,
	};
}

const optionFocus = (highlighted: boolean, keyed: boolean) =>
	highlighted && keyed ? KEYBOARD_RING : OPTION_NO_FOCUS;

interface PickParts<V extends string | null> {
	label: string;
	groups: readonly Grouped<V>[];
	open: boolean;
	setOpen: (open: boolean) => void;
	pick: (value: V) => void;
	trigger: (props: Handed) => ReactElement;
	act?: IconAct | IconLinkAct;
	acting: Acting<true>;
	several?: Several<V>;
	anchor?: RefObject<HTMLElement | null>;
	from?: HTMLElement;
}

function PickList<V extends string | null>(
	props: PickParts<V> & { value: V | undefined },
) {
	const container = use(PortalContainer);
	useQuietGuards();
	const words = useWords();
	const keyboard = useKeyed(props.trigger);
	return (
		<Select.Root
			modal={false}
			multiple={props.several !== undefined}
			value={props.several ? [...props.several.value] : (props.value ?? null)}
			onValueChange={(next) => {
				if (props.several) props.several.onChange(next as V[]);
				else props.pick(next as V);
			}}
			open={props.open}
			onOpenChange={props.setOpen}
		>
			<Select.Trigger render={(handed) => keyboard.trigger(handed)} />
			<Select.Portal container={container}>
				<Select.Positioner
					className={POSITIONER}
					anchor={props.anchor ?? props.from}
					align="start"
					alignItemWithTrigger={false}
					sideOffset={() => spacing("gap")}
				>
					<Select.Popup
						finalFocus={props.from ? () => props.from : undefined}
						onKeyDown={keyboard.popup.onKeyDown}
						onPointerMove={keyboard.popup.onPointerMove}
						className={cn(POPOVER, LAYER_POPOVER, PICKER_POPOVER, POPUP)}
					>
						<Select.List aria-label={props.label} className={LIST}>
							{props.groups.map((group, at) => (
								<Select.Group key={group.label ?? at} className={GROUP}>
									{group.label ? (
										<Select.GroupLabel
											render={<GroupLabel>{group.label}</GroupLabel>}
										/>
									) : null}
									{group.options.map((option) => {
										const chosen = inValue(
											props.several,
											props.value,
											option.value,
										);
										const blocked = optionBlocked(option, chosen);
										return (
											<Select.Item
												key={String(option.value)}
												value={option.value}
												label={option.label}
												disabled={blocked !== undefined}
												className={(state) =>
													cn(
														optionLook(blocked, state.highlighted),
														optionFocus(state.highlighted, keyboard.keyed),
													)
												}
											>
												<OptionText option={option} chosen={chosen} />
												<Select.ItemIndicator className={TICK}>
													<Icon name="Check" fit="body" />
												</Select.ItemIndicator>
											</Select.Item>
										);
									})}
								</Select.Group>
							))}
						</Select.List>
						{props.groups.every((group) => group.options.length === 0) ? (
							<NoMatches>{words.noOptions}</NoMatches>
						) : null}
						{props.act ? (
							<PickAct
								act={props.act}
								acting={props.acting}
								done={() => props.setOpen(false)}
								onFocus={keyboard.leave}
							/>
						) : null}
					</Select.Popup>
				</Select.Positioner>
			</Select.Portal>
		</Select.Root>
	);
}

interface SearchItemProps<V extends string | null> {
	option: Option<V>;
	index?: number;
	chosen: boolean;
	keyed: boolean;
	landed: boolean;
	size?: number;
	place?: number;
}

function SearchItemBase<V extends string | null>(props: SearchItemProps<V>) {
	const { option, chosen } = props;
	const blocked = optionBlocked(option, chosen);
	return (
		<Combobox.Item
			value={option}
			index={props.index}
			data-index={props.index}
			aria-setsize={props.size}
			aria-posinset={props.place}
			disabled={blocked !== undefined}
			className={(state) =>
				cn(
					optionLook(blocked, state.highlighted),
					optionFocus(
						state.highlighted,
						blocked === undefined ? props.keyed : props.landed,
					),
				)
			}
		>
			<OptionText option={option} chosen={chosen} />
			<Combobox.ItemIndicator className={TICK}>
				<Icon name="Check" fit="body" />
			</Combobox.ItemIndicator>
		</Combobox.Item>
	);
}

const SearchItem = memo(SearchItemBase) as typeof SearchItemBase;

function SearchRows<V extends string | null>(props: {
	groups: readonly Grouped<V>[];
	highlight: { index: number; reveal: boolean } | undefined;
	several?: Several<V>;
	current: V | undefined;
	keyed: boolean;
	landed: boolean;
}) {
	const matches = Combobox.useFilteredItems<Option<V>>();
	const box = useRef<HTMLDivElement>(null);
	const rows = useMemo(() => {
		const kept = new Set(matches.map((option) => option.value));
		return optionRows(
			props.groups.map((group) => ({
				label: group.label,
				options: group.options.filter((option) => kept.has(option.value)),
			})),
		);
	}, [matches, props.groups]);
	const { highlight } = props;
	const lit = highlight
		? rows.findIndex((row) => "option" in row && row.index === highlight.index)
		: -1;
	useLayoutEffect(() => {
		if (!highlight?.reveal) return;
		box.current
			?.querySelector(`[data-index="${highlight.index}"]`)
			?.scrollIntoView({ block: "nearest" });
	}, [highlight]);
	return (
		<div ref={box} className={GROUP}>
			<Window
				count={rows.length}
				keyOf={(at) => {
					const row = rows[at] as OptionRow<V>;
					return "option" in row ? String(row.option.value) : row.label;
				}}
				row={(at) => {
					const row = rows[at] as OptionRow<V>;
					if (!("option" in row))
						return <GroupLabel key={row.label}>{row.label}</GroupLabel>;
					const { option } = row;
					return (
						<SearchItem
							key={String(option.value)}
							option={option}
							index={row.index}
							size={matches.length}
							place={row.index + 1}
							chosen={inValue(props.several, props.current, option.value)}
							keyed={props.keyed}
							landed={props.landed}
						/>
					);
				}}
				box={box}
				keep={lit < 0 ? undefined : lit}
			/>
		</div>
	);
}

interface SearchGroup<V extends string | null> {
	label?: string;
	items: readonly Option<V>[];
}

function PickSearch<V extends string | null>(
	props: PickParts<V> & {
		current: Option<V> | undefined;
		chosen: Option<V>[];
	},
) {
	const container = use(PortalContainer);
	useQuietGuards();
	const words = useWords();
	const keyboard = useKeyed(props.trigger);
	const flat = props.groups.flatMap((group) => group.options);
	const virtual = flat.length >= VIRTUAL_FROM;
	const grouped = props.groups.map(
		(group): SearchGroup<V> => ({ label: group.label, items: group.options }),
	);
	const scroll = useScroller();
	const [highlight, setHighlight] = useState<{
		index: number;
		reveal: boolean;
	}>();
	return (
		<Combobox.Root
			modal={false}
			items={virtual ? flat : grouped}
			virtualized={virtual}
			onItemHighlighted={
				virtual
					? (item, details) =>
							setHighlight(
								item
									? {
											index: details.index,
											reveal: details.reason !== "pointer",
										}
									: undefined,
							)
					: undefined
			}
			autoHighlight
			multiple={props.several !== undefined}
			value={props.several ? props.chosen : (props.current ?? null)}
			onValueChange={(next) => {
				if (props.several)
					props.several.onChange((next as Option<V>[]).map((one) => one.value));
				else if (next) props.pick((next as Option<V>).value);
			}}
			onInputValueChange={(_, details) => {
				if (props.several && details.isItemPress) details.cancel();
			}}
			open={props.open}
			onOpenChange={props.setOpen}
		>
			<Combobox.Trigger render={(handed) => keyboard.trigger(handed)} />
			<Combobox.Portal container={container}>
				<Combobox.Positioner
					className={POSITIONER}
					anchor={props.anchor ?? props.from}
					align="start"
					sideOffset={() => spacing("gap")}
				>
					<Combobox.Popup
						finalFocus={props.from ? () => props.from : undefined}
						onKeyDown={keyboard.popup.onKeyDown}
						onPointerMove={keyboard.popup.onPointerMove}
						aria-label={props.label}
						className={cn(POPOVER, LAYER_POPOVER, PICKER_POPOVER, POPUP)}
					>
						<div className={cn(field({}), FIELD_GLYPH, SEARCH)}>
							<Icon name="Search" fit="control" />
							<Combobox.Input
								onKeyDown={keyboard.input.onKeyDown}
								placeholder={words.search}
								aria-label={words.search}
								className={cn(fieldValue({ kind: "search" }), SEARCH_VALUE)}
							/>
						</div>
						{virtual ? (
							<Combobox.List ref={scroll.ref} className={LIST}>
								<Scroller value={scroll}>
									<SearchRows<V>
										groups={props.groups}
										highlight={highlight}
										several={props.several}
										current={props.current?.value}
										keyed={keyboard.keyed}
										landed={keyboard.landed}
									/>
								</Scroller>
							</Combobox.List>
						) : (
							<Combobox.List className={LIST}>
								{(group: SearchGroup<V>) => (
									<Combobox.Group
										key={group.label ?? ""}
										items={group.items}
										className={GROUP}
									>
										{group.label ? (
											<Combobox.GroupLabel
												render={<GroupLabel>{group.label}</GroupLabel>}
											/>
										) : null}
										<Combobox.Collection>
											{(option: Option<V>) => (
												<SearchItem
													key={String(option.value)}
													option={option}
													chosen={inValue(
														props.several,
														props.current?.value,
														option.value,
													)}
													keyed={keyboard.keyed}
													landed={keyboard.landed}
												/>
											)}
										</Combobox.Collection>
									</Combobox.Group>
								)}
							</Combobox.List>
						)}
						<Combobox.Empty>
							<NoMatches>{words.noMatches}</NoMatches>
						</Combobox.Empty>
						{props.act ? (
							<PickAct
								act={props.act}
								acting={props.acting}
								done={() => props.setOpen(false)}
								onFocus={keyboard.leave}
							/>
						) : null}
					</Combobox.Popup>
				</Combobox.Positioner>
			</Combobox.Portal>
		</Combobox.Root>
	);
}

type SheetParts<V extends string | null> = PickParts<V> & {
	value: V | undefined;
	searching: boolean;
};

function PickSheet<V extends string | null>(props: SheetParts<V>) {
	const [sheet] = useState(() => Dialog.createHandle<unknown>());
	const first = useRef<HTMLButtonElement>(null);
	return (
		<>
			<Dialog.Trigger
				handle={sheet}
				render={(handed) => props.trigger(handed)}
			/>
			<SheetLayer
				tall={props.searching}
				handle={sheet}
				open={props.open}
				onOpen={() => props.setOpen(true)}
				onClose={() => props.setOpen(false)}
				focus={first}
			>
				<SheetHead title={props.label} onClose={() => props.setOpen(false)} />
				<PickRows
					label={props.label}
					groups={props.groups}
					value={props.value}
					several={props.several}
					searching={props.searching}
					setOpen={props.setOpen}
					pick={props.pick}
					act={props.act}
					acting={props.acting}
					first={first}
				/>
			</SheetLayer>
		</>
	);
}

interface PickOptionProps<V extends string | null> {
	option: Option<V>;
	place: number;
	size: number;
	flat: number;
	chosen: boolean;
	stands: boolean;
	first: RefObject<HTMLButtonElement | null>;
	pick: (value: V) => void;
}

function PickOptionBase<V extends string | null>(props: PickOptionProps<V>) {
	const { option, chosen, stands } = props;
	const blocked = optionBlocked(option, chosen);
	return (
		<button
			ref={stands ? props.first : undefined}
			type="button"
			role="option"
			aria-selected={chosen}
			aria-disabled={blocked !== undefined || undefined}
			aria-setsize={props.size}
			aria-posinset={props.place + 1}
			data-index={props.flat}
			tabIndex={stands ? 0 : -1}
			onClick={() => {
				if (blocked === undefined) props.pick(option.value);
			}}
			className={cn(
				optionLook(blocked),
				OPTION_BUTTON,
				blocked === undefined && OPTION_FOCUS_WASH,
			)}
		>
			<OptionText option={option} chosen={chosen} />
			{chosen ? (
				<span className={TICK}>
					<Icon name="Check" fit="body" />
				</span>
			) : null}
		</button>
	);
}

const PickOption = memo(PickOptionBase) as typeof PickOptionBase;

function PickGroupBox<V extends string | null>(props: {
	group: Grouped<V>;
	before: number;
	stop: V | undefined;
	first: RefObject<HTMLButtonElement | null>;
	several?: Several<V>;
	value: V | undefined;
	pick: (value: V) => void;
}) {
	const { group, before, stop } = props;
	const box = useRef<HTMLDivElement>(null);
	const { options: items } = group;
	const kept = items.findIndex((option) => option.value === stop);
	return (
		// biome-ignore lint/a11y/useSemanticElements: a listbox's group of options
		<div role="group" className={GROUP}>
			{group.label ? <GroupLabel>{group.label}</GroupLabel> : null}
			<div ref={box} className={GROUP}>
				<Window
					count={items.length}
					keyOf={(place) => String(items[place]?.value)}
					row={(place) => {
						const option = items[place] as Option<V>;
						return (
							<PickOption
								key={String(option.value)}
								option={option}
								place={place}
								size={items.length}
								flat={before + place}
								chosen={inValue(props.several, props.value, option.value)}
								stands={place === kept}
								first={props.first}
								pick={props.pick}
							/>
						);
					}}
					box={box}
					keep={kept < 0 ? undefined : kept}
				/>
			</div>
		</div>
	);
}

function PickRows<V extends string | null>(
	props: Omit<SheetParts<V>, "open" | "trigger"> & {
		first: RefObject<HTMLButtonElement | null>;
	},
) {
	const words = useWords();
	const [search, setSearch] = useState("");
	const typed = search.trim().toLowerCase();
	const shown = props.groups
		.map((group) => ({
			...group,
			options: group.options.filter((option) =>
				option.label.toLowerCase().includes(typed),
			),
		}))
		.filter((group) => group.options.length > 0);
	const listed = shown.flatMap((group) => group.options);
	const isChosen = (one: V) => inValue(props.several, props.value, one);
	const [active, setActive] = useState<V>();
	const kept = listed.find((option) => isChosen(option.value));
	const free = listed.find(
		(option) => optionBlocked(option, false) === undefined,
	);
	const stop = (
		listed.find((option) => option.value === active) ??
		kept ??
		free ??
		listed[0]
	)?.value;
	const latest = useRef(props.pick);
	latest.current = props.pick;
	const [pick] = useState(() => (value: V) => latest.current(value));
	const scroll = useScroller();
	const [wanted, setWanted] = useState<{ index: number }>();
	useLayoutEffect(() => {
		if (!wanted) return;
		scroll.holder.current
			?.querySelector<HTMLElement>(`[data-index="${wanted.index}"]`)
			?.focus();
	}, [wanted]);
	const indexOf = (target: HTMLElement) =>
		Number(target.closest<HTMLElement>('[role="option"]')?.dataset.index);
	return (
		<div className={SHEET_ROWS}>
			{props.searching ? (
				<div className={SEARCH_REGION}>
					<Input
						label={words.search}
						kind="search"
						value={search}
						onChange={setSearch}
					/>
				</div>
			) : null}
			<div
				ref={scroll.ref}
				role="listbox"
				aria-multiselectable={props.several ? true : undefined}
				aria-label={props.label}
				onKeyDown={(event) => {
					const { target } = event;
					if (!(target instanceof HTMLElement)) return;
					if (target.getAttribute("role") !== "option") return;
					const at = indexOf(target);
					const last = listed.length - 1;
					const next =
						event.key === "ArrowDown"
							? (at + 1) % listed.length
							: event.key === "ArrowUp"
								? (at - 1 + listed.length) % listed.length
								: event.key === "Home"
									? 0
									: event.key === "End"
										? last
										: undefined;
					if (next === undefined) return;
					event.preventDefault();
					setActive(listed[next]?.value);
					setWanted({ index: next });
				}}
				onFocus={(event) => {
					const { target } = event;
					if (!(target instanceof HTMLElement)) return;
					if (target.getAttribute("role") !== "option") return;
					setActive(listed[indexOf(target)]?.value);
				}}
				className={LISTBOX}
			>
				<Scroller value={scroll}>
					{shown.map((group, at) => (
						<PickGroupBox<V>
							key={group.label ?? at}
							group={group}
							before={shown
								.slice(0, at)
								.reduce((sum, each) => sum + each.options.length, 0)}
							stop={stop}
							first={props.first}
							several={props.several}
							value={props.value}
							pick={pick}
						/>
					))}
				</Scroller>
			</div>
			{shown.length === 0 ? (
				<NoMatches>
					{props.groups.some((group) => group.options.length > 0)
						? words.noMatches
						: words.noOptions}
				</NoMatches>
			) : null}
			{props.act ? (
				<PickAct
					act={props.act}
					acting={props.acting}
					done={() => props.setOpen(false)}
				/>
			) : null}
		</div>
	);
}
