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
import { nounOf } from "@slotform/ui-core/rules";
import type { Tone } from "@slotform/ui-core/tokens";
import {
	CHIPS_RUN,
	CHIPS_TRIGGER,
	FIELD_GLYPH,
	FIELD_PLACEHOLDER,
	FIELD_QUIET,
	field,
	fieldValue,
	HAIRLINE,
	ITEM_FACT_HIT,
	ITEM_PILL,
	ITEM_PILL_ACT,
	ITEM_PILL_GLYPH,
	ITEM_PILL_HEAD,
	ITEM_PILL_HIT,
	ITEM_PILL_STATE_ACT,
	LAYER_POPOVER,
	OPTION_GROUP_LABEL,
	OPTION_ROW,
	PICKER_EMPTY,
	PICKER_PILL,
	PICKER_POPOVER,
	PICKER_VALUE,
	type PickerFit,
	POPOVER,
	PRESS_WASH,
	picker,
	ROW_LEADING,
	row,
	STATE_CHIP_LABEL,
	stateChip,
	text,
	textStrong,
	WORD_ACT,
} from "@slotform/ui-core/variants";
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

// A field-fit trigger is the field box (at the bar fit, or a form's field
// height in a `FormField`); open, it keeps the accent edge a focused field
// takes, and the ring under the keyboard. It yields only past its line, so a
// long value truncates before the chevron.
const FIELD_TRIGGER =
	"flex min-w-0 max-w-full items-center text-start focus-visible:outline-offset-(--focus-ring-edge-offset)";
const FIELD_OPEN =
	"in-data-[modality=keyboard]:outline-2 outline-offset-(--focus-ring-edge-offset) outline-ring";
// The error edge stands over the accent edge, as on a focused field.
const OPEN_EDGE = "border-accent";
const FIELD_VALUE = "min-w-0 grow truncate";
// A pick of several: the chips wrap in a run, and the trigger that opens the
// list stands beside it, filling what the run leaves, its chevron at the box's
// end; the run wraps, so the chevron never takes a line of its own.
const SEVERAL_BOX = "flex items-stretch min-w-0";
const SEVERAL_RUN = "flex items-center gap-gap min-w-0";
const WRAPS = "flex-wrap";
// In a rule's row the run keeps its one line (it does not wrap): its one chip
// truncates, and the token that stands for several is the trigger's own, so a
// press on it opens the list.
const FOLDED = "flex min-w-0 grow items-center";
const SEVERAL_TRIGGER =
	"flex grow shrink-0 items-center justify-end min-w-target max-w-full text-start";
// A row-fit trigger centres in its row and pulls back by its own padding at
// the row's end; it stands over a row's hit. Its value stands in the body ink
// (`PICKER_VALUE`) and its chevron in the meta ink; open, it holds the press
// wash and the chevron takes the body ink too. Its cap counts the pull-back, so a value
// with room stays whole and a long one still stops at its column. Its box is
// the control height, the row's, as an icon act's beside it is.
const ROW_TRIGGER = cn(
	"relative inline-flex min-w-0 min-h-control max-w-[calc(100%+var(--spacing-gap))] self-center items-center -me-gap",
	PRESS_WASH,
);
const ROW_OPEN = "bg-wash-press text-ink-body";
const ROW_VALUE = "truncate";
// A pick standing as a fact of a record's head (`fact`) is one pill, the
// trigger itself: the outlined pill around a plain value, named in the body
// ink as the facts beside it are, or, where the chosen option
// carries a state, the state pill (its dot and word) with the chevron in its
// own ink, never a state pill inside an outlined one. The hit is the target's, pulled back to
// the badge's line (`ITEM_FACT_HIT`), as a fact that opens is. A row's pick whose
// chosen option carries a state is that same state pill at a chip's height
// (the caption line between its hairlines), so a status that moves has
// one shape in a row and in a head: the pill is the trigger, its chevron
// inside at its end; its hit, the target's, overflows the row's line centred
// as every end item's does.
const PILL_HIT = "inline-flex items-center min-w-0 max-w-full";
const PILL_BOX = "inline-flex items-center min-w-0 max-w-full";
const PILL_VALUE = "truncate text-ink-body";
const PILL_STATE_VALUE = "truncate";
const PILL_CHEVRON = "flex shrink-0";
const PILL_OPEN = "bg-wash-press";
const PILL_STATE_OPEN = "border-current";
// The popover stops at the room Base UI measures below its trigger; its rows
// scroll inside it, under a search that stays. It stands at the popover's
// width, or at its anchor's (the field's box, or the trigger's) where that is
// wider, so a field the width of a sheet opens a list as wide as itself and
// never one that cuts its options short of the field's own edge.
const POPUP = "flex flex-col max-h-(--available-height) min-w-(--anchor-width)";
const POSITIONER = "z-(--layer-popover)";
const LIST = "flex flex-col gap-gap min-h-0 overflow-y-auto overscroll-contain";
const GROUP = "flex flex-col";
// The highlight washes the option under the pointer or the keyboard; the
// keyboard's highlight rings it inset as well, the wash alone being no focus
// cue, and the pointer's draws the wash alone.
const OPTION = "flex items-center";
const PRESS = "active:bg-wash-press";
const OPTION_NO_FOCUS = "outline-none";
const KEYBOARD_RING = "outline-2 -outline-offset-2 outline-ring";
// A touch option is a button: its text at the start, its focus the
// keyboard's highlight and its ring; a blocked one takes the ring alone.
const OPTION_BUTTON = "text-start focus-visible:-outline-offset-2";
const OPTION_FOCUS_WASH = "focus-visible:bg-wash-hover";
const OPTION_TEXT = "flex flex-col min-w-0 grow";
const LINE = "truncate";
// A blocked option's label and reason; it takes no press wash.
const BLOCKED_INK = "text-ink-disabled";
const TICK = "flex shrink-0 text-ink-body";
// A glyph leads an option in the row's leading region.
const LEADING = "flex shrink-0 items-center justify-center";
// An option's own chip stands after its text and keeps its word whole: the text
// truncates before it does, and only a chip past the short measure is cut.
const CHIP_AFTER = "flex shrink-0 max-w-measure-short";
const SEARCH = "flex grow items-center";
const SEARCH_VALUE =
	"min-w-0 grow truncate outline-none placeholder:text-ink-meta";
const SEARCH_REGION = "flex px-pad";
// The sheet's rows stand a pair under its head and the search, clear of a
// phone's home indicator; a long list scrolls.
const SHEET_ROWS = "flex flex-col gap-gap pt-gap pb-pad min-h-0";
const LISTBOX = "flex flex-col min-h-0 overflow-y-auto overscroll-contain";
// The act that ends the list stands under a hairline across it, a float
// inset below the line.
const ACT_REGION = "flex flex-col border-t pt-gap";
const ACT_ROW = cn(
	"flex items-center text-start",
	PRESS_WASH,
	"focus-visible:-outline-offset-2",
);
const ACT_GLYPH = "flex shrink-0 text-ink-meta";

const NO_MATCHES = "flex items-center";

type Handed = ComponentProps<"button">;

// A pick's props once its value is drawn: the viewer's pick or the
// selection's, no longer a datum.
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

// Whether an option is in the value: the set of a pick of several, else the
// one value.
const inValue = <V extends string | null>(
	several: Several<V> | undefined,
	value: V | undefined,
	one: V,
) => (several ? several.value.includes(one) : one === value);

// An option's row: a blocked one takes no highlight and no press wash.
const optionLook = (blocked: string | undefined, highlighted = false) =>
	cn(
		row({
			state: highlighted && blocked === undefined ? "highlighted" : "rest",
		}),
		OPTION_ROW,
		OPTION,
		blocked === undefined && PRESS,
	);

// An option's label (the empty choice in the placeholder's ink) over its
// line; an option leading with a state shows its status's dot, one leading
// with an avatar its avatar, and its chip after the text.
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

// The act that ends the list under a hairline: its glyph and label on a row,
// washed under the pointer and the press; it closes the list as it runs.
// The picker holds its act's attempt (`acting`) past the list's close (the
// list unmounts with it): a rejection toasts with Retry.
function PickAct(props: {
	act: IconAct | IconLinkAct;
	acting: Acting<true>;
	done: () => void;
	onFocus?: () => void;
}) {
	const { act, acting } = props;
	// An option's row, in the popover and the touch sheet alike, so on touch it
	// stands at the target.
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

// What a list says on a row of its own when it holds nothing: the search
// matches no option, or there is no option to choose yet.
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

// Base UI's group label renders through it, handing the id its group is named
// by, so the given props stand on the element.
function GroupLabel(props: ComponentProps<"div">) {
	return <div {...props} className={GROUP_LABEL} />;
}

// What every pick draws: the public `Picker`'s field and row triggers, or a
// trigger its composer draws (the Shell's switcher), over the one list. Outside
// the package's exports.
interface Composed {
	/** Where it stands: a public fit, or `fact`, a fact of a record's head, which stands as the row fit does but for its trigger: one pill, the outlined pill around a plain value (in the body ink, as the facts beside it) or the state pill of a chosen option that carries a state, each with its chevron, at the badge's height (the meta line), in the target's hit box pulled back to that line, so a facts line holds one height whichever kinds of fact it holds. */
	fit?: PickerFit | "fact";
	/** A trigger drawn by the composer, handed Base UI's props and whether the list is open. */
	drawn?: (handed: Handed, open: boolean) => ReactElement;
	/** `-1` where the trigger's host holds the tab stop (a tree's row); absent, the trigger keeps its own. */
	tabIndex?: -1;
	/** Its data is not here: the trigger's box filled at its loaded size, its content not drawn, inert, so no list opens. */
	painted?: boolean;
	/** A term of a rule's row: the trigger reads its value alone, never the bar's "label: value", since the row's other term names what it sets; the label stays its accessible name. */
	term?: boolean;
	/** A pick of several in a rule's row, which stays one line: its chips are one while it holds one value, and two or more fold to one token naming how many, the values ticked in its list. */
	fold?: boolean;
	/** The pill's dot: the tone of the context the Pane reads in, drawn before the label (a Pane's context pick). */
	state?: Tone;
	/** The list's open state, held by the composer that opens it from another control too (a Pane bar's More): `from` is that control, which the list then opens against and hands focus back to. */
	opens?: {
		open: boolean;
		set: (open: boolean) => void;
		from?: HTMLElement;
	};
	/** Set by a `FormField` around the pick: the box stands at the form's field height, `edge-error` when the field is in error and the disabled fill when it is disabled, and the field's label names the pick (so no `placeholder` falls back to it). */
	form?: { invalid: boolean; disabled: boolean };
}

// Base UI's list sets a value of its own when its items change without the
// held one (null, or the first value it was given), and its registry keeps
// the regions of unmounted items, so it does so too when they all unmount as
// the options wait. The viewer only ever picks an option the list holds, or
// toggles one in or out of a set, so any other change is the list's and never
// reaches the app.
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

// `Array.isArray` narrows a readonly array to `any[]`; this keeps its items.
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
	// The value is the viewer's pick once made, else the selection's; a painted
	// pick draws as a single one, as the stand-in is no array.
	const { draft } = given;
	// Waiting options paint the trigger as a waiting value does, and the list
	// has no rows to open.
	const { drawn: waiting, retry } = given.listed;
	const options: PickOptions<V> = waiting.painted ? [] : waiting.value;
	const groups = groupsOf(options);
	const flat = groups.flatMap((group) => group.options);
	// A value whose read ended leaves the box empty and blocked: opening it
	// says why and opens nothing, so nothing can be picked.
	const ended = draft.ended;
	const painted = given.painted || (draft.painted && !ended) || waiting.painted;
	// The draft's value and the given `onChange` are typed apart, so the
	// compiler cannot see that a set's value comes with a set's `onChange`.
	const props = {
		...given,
		value: draft.painted ? undefined : draft.value,
		onChange: (next: V | V[]) => {
			if (!viewerPicked(flat, draft.value, next)) return;
			draft.change(next, () => given.onChange(next));
		},
	} as Drawn<V>;
	const { label, placeholder, fit: placed = "field", act, drawn, fold } = given;
	// A head's fact stands as a row's pick does but for its trigger.
	const fact = placed === "fact";
	const fit = fact ? "row" : placed;
	const { form } = given;
	const acting = useAct("toast");
	const words = useWords();
	// What an empty box says: the hint, else the generic word in a row (its label
	// leads the accessible name, never the trigger's text), else what is picked (a field's own label
	// stands over it already).
	const hint =
		placeholder ?? (form ? undefined : fit === "row" ? words.choose : label);
	const fieldBox = field({
		state: form?.invalid ? "error" : "rest",
	});
	// The field box's hover edge yields to the error edge and the disabled fill.
	const states = form?.disabled ? BOX_DISABLED : !form?.invalid && BOX_HOVER;
	// A pick of several: its value is an array, which `Several` types as one.
	const several = isSeveral(props) ? props : undefined;
	const value = isSeveral(props) ? undefined : props.value;
	const set = several?.value;
	// A bar pick with nothing picked is quiet (`FIELD_QUIET`).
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
	// Past six options a search leads the list. The form follows the count only
	// while the list is closed, so a count crossing six never tears down an
	// open list and its focus.
	const many = flat.length > SEARCH_PAST;
	const [searching, setSearching] = useState(many);
	if (!open && searching !== many) setSearching(many);
	// A pick of several keeps its list open, an option toggling in and out.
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
	// A pick of several in a rule's row folds two or more values to one count.
	const folded = fold === true && chosen.length > 1;
	const count = `${chosen.length} ${nounOf(label)}`;
	// The words the trigger shows: its value (the chip's word after the
	// value's), else the hint an empty box says; a pick of several's, the
	// folded count or the empty word, its chips standing outside the trigger.
	const shownWords = () => {
		if (!several)
			return current
				? `${current.label}${current.chip ? ` ${current.chip.label}` : ""}`
				: hint;
		if (chosen.length === 0) return hint ?? words.none;
		return folded ? count : undefined;
	};
	const shown = shownWords();
	// A trigger is named by its label and what it shows, "label, shown" (WCAG
	// 2.5.3: the name holds the visible text, an empty box's hint as a value's),
	// and by its label alone where it shows nothing else. The bar's pill is
	// named by what it shows alone.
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
	// An option carrying a state shows as its status in a field box; at the
	// row fit the trigger is the state pill itself (`pill`).
	const status = leads.tone ? (
		<StatusBase tone={leads.tone} label={current?.label} />
	) : null;
	// The option's kind stands after its value, on the trigger as in the list.
	const kind = current?.chip ? (
		<span className={CHIP_AFTER}>
			<Chip {...current.chip} />
		</span>
	) : null;
	// With no value the trigger shows what is picked in the placeholder's ink.
	const unset = current === undefined;
	const rowValue = (
		<span className={cn(PICKER_VALUE, ROW_VALUE, unset && FIELD_PLACEHOLDER)}>
			{current?.label ?? hint}
		</span>
	);
	// A set pick in a toolbar (the bar fit) reads its
	// label then its value, so a value that other filters could share
	// ("Change") is told apart ("Work type: Change"); the empty choice (a `null`
	// option, the way to clear) reads the label alone, as an unset pick does.
	// Every other place reads the value alone, its label standing over it or
	// beside it already, a rule's term too, whose row names it.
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
	// A removed chip hands focus to the next chip's remove act, else the
	// previous one's, else the trigger.
	const removeChip = (picks: Several<V>, option: Option<V>, at: number) => {
		const chips = run.current?.children;
		const near = chips?.[at + 1] ?? chips?.[at - 1];
		const next = near?.querySelector("button") ?? box.current?.lastElementChild;
		picks.onChange(toggled(picks.value, option.value));
		if (next instanceof HTMLElement) next.focus();
	};
	// The chips of a pick of several, centred in the box a badge's room clear, each
	// hold their own remove act, so the box is no button: the trigger that
	// opens the list stands after them.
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
	// A head's pill stands at the badge's height, the meta line; a row's is a
	// chip's, its caption line between its hairlines.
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
	// The bar's pill wears its name as a tooltip on a pointer, as an icon act
	// does, so a label its share of the bar cuts is read whole.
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
	// A field's options that ended draw their sentence and Retry in the value column,
	// in the trigger's place: a trigger over nothing to choose is a blank box, and the
	// line under it left the label centred between the two.
	const lone =
		fit === "field" &&
		form !== undefined &&
		waiting.painted &&
		isEnded(waiting.phase);
	return (
		<>
			{lone ? null : view}
			{/* A row's pick says nothing under itself: its box stands blocked, and the sheet that holds the row says the failure once (`PicksLine`). */}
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

// A pick read by its label then its value ("Work type: Change"), the empty
// choice (a `null` option, the way to clear) by its label alone. Outside the
// package's exports.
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
		// The overloads pair a set's value with a set's `onChange`; the
		// implementation's one signature cannot.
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

// Whether the keyboard moved the highlight last: a key on the trigger or in
// the popup (an Enter that opens it among them) sets it, the pointer clears it.
// A searchable list's keys land on its input, which keeps them from the popup:
// `landed` is the same for those keys, read by the blocked row alone (an
// enabled row there marks the key's position with the wash).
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
		// Focus leaving the options for the act takes the keyboard's ring with it.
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
	// A pick of several: its chosen values and what hears their new set.
	several?: Several<V>;
	// The box the list opens against and takes its width from, where the trigger
	// is only the part of it that opens the list (a pick of several's chevron).
	anchor?: RefObject<HTMLElement | null>;
	// The control the list opened from where it is not the trigger (`opens`).
	from?: HTMLElement;
}

// The desktop list of six options or fewer: Base UI's select supplies the
// listbox, its keyboard and its typeahead.
function PickList<V extends string | null>(
	props: PickParts<V> & { value: V | undefined },
) {
	const container = use(PortalContainer);
	useQuietGuards();
	const words = useWords();
	const keyboard = useKeyed(props.trigger);
	return (
		<Select.Root
			// Not modal: a modal select locks the page's scroll, which changes the
			// root's overflow and gutter and moves the page as the list opens.
			modal={false}
			multiple={props.several !== undefined}
			value={props.several ? [...props.several.value] : (props.value ?? null)}
			// Base UI types `next` by `multiple`, which is decided at run time.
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

// One option of the search list, on the row its place gives: the label over
// its line, the tick on the chosen one. `index` is the option's place in
// the filtered list when the list is virtual, which Base UI cannot read off a
// DOM that holds only a window of it.
interface SearchItemProps<V extends string | null> {
	option: Option<V>;
	index?: number;
	chosen: boolean;
	/** The key moved the highlight last (a blocked row marks it by the key landing on it). */
	keyed: boolean;
	landed: boolean;
	/** The option's place among all the filtered ones (`place` of `size`, from 1), when the list is virtual. */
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
					// A blocked row has no wash to mark the key's position, so the key landing on it rings it.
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

// `memo` returns a component without the type parameter it wraps.
const SearchItem = memo(SearchItemBase) as typeof SearchItemBase;

// The rows of a long search list: the filtered options, a group's label ahead
// of its first match, in a box the list's scroller holds. Only the rows near
// the scroller's view stand, and the highlighted one stays mounted and is
// brought into view as a key moves it, so the keys reach every option.
function SearchRows<V extends string | null>(props: {
	groups: readonly Grouped<V>[];
	/** The option Base UI highlighted last, and whether to bring it into view. */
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
					// `Window` hands only indexes under its `count`, the list's length.
					const row = rows[at] as OptionRow<V>;
					return "option" in row ? String(row.option.value) : row.label;
				}}
				row={(at) => {
					// `Window` hands only indexes under its `count`, the list's length.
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

// A group as Base UI's combobox reads one: its options under `items`. A group
// without them reads as one item, so the list holds one item per group and
// drops any highlight past the first.
interface SearchGroup<V extends string | null> {
	label?: string;
	items: readonly Option<V>[];
}

// The desktop list past six options: Base UI's combobox filters the rows by
// the search typed at the popover's head. From `VIRTUAL_FROM` options the
// list is virtual: Base UI keeps the order and the highlight of every option,
// and only a window of them is drawn.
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
			// Base UI types `next` by `multiple`, which is decided at run time.
			onValueChange={(next) => {
				if (props.several)
					props.several.onChange((next as Option<V>[]).map((one) => one.value));
				else if (next) props.pick((next as Option<V>).value);
			}}
			// The search stays typed while several are picked from one query.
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

// The touch sheet: the rows edge to edge under the sheet's head, a search
// leading them past six options, which stands the sheet full height. It opens
// focused on the options' tab stop.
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

// One option of the sheet: a button that is a row of the listbox. It reads its
// place in its group (`place` of `size`, from 1), which the rows a window
// leaves unmounted do not tell, and where it stands among all the options
// (`flat`, which the keys move by).
interface PickOptionProps<V extends string | null> {
	option: Option<V>;
	place: number;
	size: number;
	flat: number;
	chosen: boolean;
	/** The option holds the listbox's one tab stop. */
	stands: boolean;
	/** What the sheet takes focus on as it opens: the tab stop's button. */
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

// `memo` returns a component without the type parameter it wraps.
const PickOption = memo(PickOptionBase) as typeof PickOptionBase;

// One group of the sheet's options: its label over its rows, which stand in a
// box of their own so a long group windows them, the tab stop's row kept
// mounted.
function PickGroupBox<V extends string | null>(props: {
	group: Grouped<V>;
	/** How many options stand before this group's. */
	before: number;
	/** The option holding the tab stop. */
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
						// `Window` hands only indexes under its `count`, the list's length.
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

// The sheet's rows hold the search, so it leaves with the sheet however it
// closes (a pick, the act, the scrim, Escape) and the next open starts from
// every option.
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
	// The options are one tab stop that the arrows move: it starts on the chosen
	// one, else the first that can be chosen, and follows focus.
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
	// The options are a window's rows, so a press hears the latest pick through
	// one function and no row renders for another's.
	const latest = useRef(props.pick);
	latest.current = props.pick;
	const [pick] = useState(() => (value: V) => latest.current(value));
	// The option a key is moving the focus to; it stands mounted by then, the
	// window keeping the tab stop's row, and takes the focus.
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
					// The arrows wrap and Home and End go to the ends, over every
					// option, mounted or not.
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
