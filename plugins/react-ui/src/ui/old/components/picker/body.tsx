import { Combobox } from "@base-ui/react/combobox";
import { Drawer } from "@base-ui/react/drawer";
import { Popover } from "@base-ui/react/popover";
import { Select } from "@base-ui/react/select";
import type { Offered } from "@slotform/ui-core/acts";
import { cn } from "@slotform/ui-core/cn";
import type {
	IconLinkAct,
	Option,
	OptionGroup,
} from "@slotform/ui-core/descriptors";
import {
	optionBlocked,
	optionLeading,
	optionMeta,
	toggled,
} from "@slotform/ui-core/list-state";
import {
	groupsOf,
	type OptionRow,
	optionRows,
	type PickOptions,
	pickCurrent,
	SEARCH_PAST,
	type Several,
} from "@slotform/ui-core/pick";
import {
	type Acting,
	type Draft,
	useActs,
	useOffer,
} from "@slotform/ui-core/react/acts";
import { useOptions } from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import { type Datum, type Fielded, isEnded } from "@slotform/ui-core/read";
import type { OptionText } from "@slotform/ui-core/reason";
import { FIELD_GLYPH, field, fieldValue } from "@slotform/ui-core/roster/input";
import {
	HAIRLINE,
	OPTION_BLOCKED,
	OPTION_GROUP_LABEL,
	OPTION_LAYOUT,
	OPTION_ROW,
	OPTION_STACK,
	PICKER_EMPTY,
	PICKER_POPOVER,
} from "@slotform/ui-core/roster/picker";
import { ROW_LEADING, row } from "@slotform/ui-core/roster/row";
import {
	LAYER_POPOVER,
	POPOVER,
	POPOVER_POSITIONER,
	PRESS_WASH,
	text,
} from "@slotform/ui-core/roster/shared";
import { textStrong } from "@slotform/ui-core/roster/text";
import { VIRTUAL_FROM } from "@slotform/ui-core/window";
import {
	type ComponentProps,
	type KeyboardEvent,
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
import { createPortal } from "react-dom";
import type { IconAct } from "../../../lib/act.ts";
import { useAct, useHeldDraft } from "../../../lib/act.ts";
import { useQuietGuards } from "../../../lib/guards.ts";
import { spacing } from "../../../lib/measure.ts";
import { follow } from "../../../lib/navigate.ts";
import { Painted } from "../../../lib/paint.tsx";
import { PortalContainer } from "../../../lib/portal.ts";
import { OptionsLine } from "../../../lib/read.tsx";
import { Scroller, useScroller, Window } from "../../../lib/window.tsx";
import { Icon, IconBase } from "../../atoms/icon/index.tsx";
import { StatusDot } from "../../atoms/status/dot.tsx";
import { Avatar } from "../avatar/index.tsx";
import { Chip } from "../chip/index.tsx";
import { SheetHead } from "../sheet/head.tsx";
import { SheetLayer, useRaised } from "../sheet/layer.tsx";

const POPUP = "flex flex-col max-h-(--available-height) min-w-(--anchor-width)";
const LIST =
	"flex flex-col gap-gap min-h-0 overflow-y-auto overscroll-contain outline-none";
const PRESS = "active:bg-wash-press";
const OPTION_RING =
	"outline-none focus-ring-inside keyboard:data-highlighted:not-[:hover]:[:is([role=listbox]:focus-within,:root:has(input[role=combobox]:focus)_[role=listbox])_&]:focus-ring";
const OPTION_TEXT = "flex flex-col min-w-0 grow";
const LINE = "truncate";
const TICK = "flex shrink-0 text-ink-body";
const LEADING = "flex shrink-0 items-center justify-center";
/** The room a chip after a value or an option label takes. Outside the package's exports. */
export const CHIP_AFTER = "flex shrink-0 max-w-measure-short";
const SEARCH = "flex grow items-center";
const SEARCH_VALUE =
	"min-w-0 grow truncate outline-none placeholder:text-ink-meta";
const SEARCH_REGION = "flex px-pad";
const SEARCH_INLINE = "contents";
const HELD = "flex flex-col min-h-0";
const SHEET_ROWS = "flex flex-col gap-gap pt-gap pb-pad min-h-0";
const ACT_REGION = "flex flex-col border-t pt-gap";
const ACT_ROW = cn(
	"flex items-center text-start",
	PRESS_WASH,
	"focus-ring-inside",
);
const ACT_GLYPH = "flex shrink-0 text-ink-meta";
const NO_MATCHES = "flex items-center";

type Handed = ComponentProps<"button">;

/** What a host draws its trigger from: Base UI's props for the element, whether the list stands open, the chosen option (one) or options (several), and `pick`, which a chip's remove calls. */
export interface Face<V extends string | null> {
	handed: Handed;
	open: boolean;
	current: Option<V> | undefined;
	chosen: readonly Option<V>[];
	several: boolean;
	empty: boolean;
	painted: boolean;
	ended: boolean;
	box: RefObject<HTMLDivElement | null>;
	pick: (value: V) => void;
}

/** The props of the button a trigger draws: Base UI's, held still while the pick waits or ended, named `name`. */
export const pressOf = <V extends string | null>(
	face: Face<V>,
	name: string,
) => ({
	...face.handed,
	inert: face.painted || undefined,
	"aria-disabled": face.ended || undefined,
	type: "button" as const,
	"aria-label": name,
});

/** What a trigger reads for its name: the label, and the value it shows after a comma where that differs. */
export const labelled = (label: string, shown: string | undefined) =>
	shown === undefined || shown === label ? label : `${label}, ${shown}`;

/** What a trigger of one shows: the chosen option's label and its chip's, or the hint. */
export const shownOf = (
	current: Option<string | null> | undefined,
	hint: string | undefined,
) =>
	current
		? `${current.label}${current.chip ? ` ${current.chip.label}` : ""}`
		: hint;

/** The name of an option after its pick's label, as a bar reads it; the empty choice reads as the label alone. */
export function labelThenValue<V extends string | null>(
	label: string,
	option: Option<V>,
): string {
	return option.value === null ? label : `${label}: ${option.label}`;
}

/** The chosen value or values of a pick and what hears them, as a public pick takes them. */
export interface Picked<V extends string | null> {
	value?: Datum<V | readonly V[] | undefined>;
	onChange: ((value: V) => unknown) | ((value: V[]) => unknown);
}

type Listed<V extends string | null> = ReturnType<
	typeof useOptions<PickOptions<V>>
>;

type PickLine = "under" | "lone" | "mark";

interface BodyProps<V extends string | null> {
	label: string;
	act?: Offered<IconAct | IconLinkAct>;
	draft: Draft<V | readonly V[] | undefined>;
	onChange: Picked<V>["onChange"];
	listed: Listed<V>;
	trigger: (face: Face<V>) => ReactElement;
	line?: PickLine;
	opens?: {
		open: boolean;
		set: (open: boolean) => void;
		from?: HTMLElement;
	};
}

/** The pick of one option or several over the options its host reads: the host's trigger opens them in a popover where the viewport is wide and in a sheet where it is narrow (`useRaised`), a search leading a long list. Crossing the floor while open keeps the list open, its query, its highlighted option and the focus. */
export function PickBody<V extends string | null>(props: BodyProps<V>) {
	const { label, act, draft, listed, line } = props;
	const { drawn: waiting, retry } = listed;
	const groups = groupsOf<V>(waiting.painted ? [] : waiting.value);
	const flat = groups.flatMap((group) => group.options);
	const ended = draft.ended;
	const held = draft.painted ? undefined : draft.value;
	const save = props.onChange as (next: V | V[]) => unknown;
	const change = (next: V | V[]) => draft.change(next, () => save(next));
	const several: Several<V> | undefined = isSet(held)
		? { value: held, onChange: change }
		: undefined;
	const value = isSet(held) ? undefined : held;
	const acting = useAct("toast");
	const raised = useRaised();
	const box = useRef<HTMLDivElement>(null);
	const [opened, setOpened] = useState(false);
	const open = props.opens?.open ?? opened;
	const setOpen = (next: boolean) => {
		if (ended && next) {
			draft.change(undefined);
			return;
		}
		(props.opens?.set ?? setOpened)(next);
	};
	const current = pickCurrent(flat, value, several !== undefined);
	const many = flat.length > SEARCH_PAST;
	const [searching, setSearching] = useState(many);
	if (!open && searching !== many) setSearching(many);
	const chosen = (several?.value ?? []).flatMap(
		(one) => flat.find((option) => option.value === one) ?? [],
	);
	const pick = (next: V) => {
		if (several) {
			several.onChange(toggled(several.value, next));
			return;
		}
		setOpen(false);
		change(next);
	};
	const trigger = (handed: Handed) =>
		props.trigger({
			handed,
			open,
			current,
			chosen,
			several: several !== undefined,
			empty: several ? several.value.length === 0 : value == null,
			painted: (draft.painted && !ended) || waiting.painted,
			ended,
			box,
			pick,
		});
	const parts = {
		label,
		groups,
		several,
		open,
		setOpen,
		pick,
		trigger,
		act,
		acting,
		anchor: several ? box : undefined,
		from: props.opens?.from,
	};
	let view = <PickList {...parts} value={value} />;
	if (searching || raised)
		view = (
			<PickCombobox
				{...parts}
				current={current}
				chosen={chosen}
				searching={searching}
				raised={raised}
			/>
		);
	const lone = line === "lone" && waiting.painted && isEnded(waiting.phase);
	return (
		<>
			{lone ? null : view}
			{line ? (
				<OptionsLine
					drawn={waiting}
					retry={retry}
					compact={line === "mark"}
					lone={lone}
				/>
			) : null}
		</>
	);
}

/** A pick holding its own draft and its own read of `options`; a rejection toasts. */
export function HeldPick<V extends string | null>(
	props: Omit<BodyProps<V>, "draft" | "listed"> & {
		value?: Picked<V>["value"];
		options: Fielded<PickOptions<V>, OptionText>;
	},
) {
	const { value, options, ...body } = props;
	return (
		<PickBody<V>
			{...body}
			draft={useHeldDraft<V | readonly V[] | undefined>(value)}
			listed={useOptions(options)}
		/>
	);
}

/** Whether a pick holds several values. */
export const isSet = <V,>(
	value: V | readonly V[] | undefined,
): value is readonly V[] => Array.isArray(value);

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
		OPTION_LAYOUT,
		blocked === undefined && PRESS,
	);

function OptionFace(props: { option: Option<string | null>; chosen: boolean }) {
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
						blocked !== undefined && OPTION_BLOCKED,
					)}
				>
					{option.label}
				</span>
				{meta ? (
					<span
						className={cn(
							text({ role: "meta" }),
							LINE,
							blocked !== undefined && OPTION_BLOCKED,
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
	act: Offered<IconAct | IconLinkAct>;
	acting: Acting<true>;
	done: () => void;
}) {
	const { acting } = props;
	const { given: act } = useOffer<IconAct | IconLinkAct>(props.act);
	useActs(
		acting,
		new Map(act && !("href" in act) ? [[true, act] as const] : []),
	);
	const look = cn(row(), OPTION_ROW, ACT_ROW);
	if (!act)
		return (
			<div className={cn(HAIRLINE, ACT_REGION)}>
				<div inert aria-hidden className={look}>
					<span className={ACT_GLYPH}>
						<IconBase name="Plus" stroke="line" painted />
					</span>
					<span className={cn(text({ role: "body" }), LINE)}>
						<Painted role="phrase" />
					</span>
				</div>
			</div>
		);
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
					onClick={(event) => {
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
					aria-disabled={act.blocked !== undefined || undefined}
					onClick={() => {
						if (act.blocked !== undefined) return;
						props.done();
						acting.press(true);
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
interface PickParts<V extends string | null> {
	label: string;
	groups: readonly OptionGroup<V>[];
	open: boolean;
	setOpen: (open: boolean) => void;
	pick: (value: V) => void;
	trigger: (props: Handed) => ReactElement;
	act?: Offered<IconAct | IconLinkAct>;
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
	return (
		<Select.Root
			modal={false}
			multiple={props.several !== undefined}
			value={props.several ? [...props.several.value] : (props.value ?? null)}
			onValueChange={(next, details) => {
				if (details.reason === "none") return;
				if (props.several) props.several.onChange(next as V[]);
				else props.pick(next as V);
			}}
			open={props.open}
			onOpenChange={props.setOpen}
		>
			<Select.Trigger render={props.trigger} />
			<Select.Portal container={container}>
				<Select.Positioner
					className={POPOVER_POSITIONER}
					anchor={props.anchor ?? props.from}
					align="start"
					alignItemWithTrigger={false}
					sideOffset={() => spacing("gap")}
				>
					<Select.Popup
						className={cn(POPOVER, LAYER_POPOVER, PICKER_POPOVER, POPUP)}
					>
						<Select.List aria-label={props.label} className={LIST}>
							{props.groups.map((group, at) => (
								<Select.Group key={group.label ?? at} className={OPTION_STACK}>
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
														OPTION_RING,
													)
												}
											>
												<OptionFace option={option} chosen={chosen} />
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
				cn(optionLook(blocked, state.highlighted), OPTION_RING)
			}
		>
			<OptionFace option={option} chosen={chosen} />
			<Combobox.ItemIndicator className={TICK}>
				<Icon name="Check" fit="body" />
			</Combobox.ItemIndicator>
		</Combobox.Item>
	);
}

const SearchItem = memo(SearchItemBase) as typeof SearchItemBase;

function SearchRows<V extends string | null>(props: {
	groups: readonly OptionGroup<V>[];
	highlight: { index: number; reveal: boolean } | undefined;
	several?: Several<V>;
	current: V | undefined;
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
		<div ref={box} className={OPTION_STACK}>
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

function PickCombobox<V extends string | null>(
	props: PickParts<V> & {
		current: Option<V> | undefined;
		chosen: readonly Option<V>[];
		searching: boolean;
		raised: boolean;
	},
) {
	const container = use(PortalContainer);
	useQuietGuards();
	const words = useWords();
	const flat = props.groups.flatMap((group) => group.options);
	const virtual = flat.length >= VIRTUAL_FROM;
	const grouped = props.groups.map(
		(group): SearchGroup<V> => ({ label: group.label, items: group.options }),
	);
	const scroll = useScroller();
	const [sheet] = useState(() => Drawer.createHandle<unknown>());
	const [highlight, setHighlight] = useState<{
		index: number;
		reveal: boolean;
	}>();
	const [query, setQuery] = useState("");
	const [held] = useState(() =>
		typeof document === "undefined" ? null : document.createElement("div"),
	);
	useLayoutEffect(() => {
		if (held) held.className = props.raised ? SHEET_ROWS : HELD;
	}, [held, props.raised]);
	const input = useRef<HTMLInputElement>(null);
	const typing = useRef(false);
	const setOpen = (next: boolean) => {
		if (!next) typing.current = false;
		props.setOpen(next);
	};
	const closeOnEscape = (event: KeyboardEvent) => {
		if (event.key !== "Escape" || event.nativeEvent.isComposing) return;
		event.preventDefault();
		event.stopPropagation();
		setOpen(false);
	};
	const search = (
		<div className={props.raised ? SEARCH_REGION : SEARCH_INLINE}>
			<div className={cn(field({}), FIELD_GLYPH, SEARCH)}>
				<Icon name="Search" fit="control" />
				<Combobox.Input
					ref={input}
					onFocus={() => {
						typing.current = true;
					}}
					onBlur={(event) => {
						if (event.relatedTarget) typing.current = false;
					}}
					placeholder={words.search}
					aria-label={words.search}
					aria-labelledby={undefined}
					className={cn(fieldValue({ kind: "search" }), SEARCH_VALUE)}
				/>
			</div>
		</div>
	);
	const rows = virtual ? (
		<Scroller value={scroll}>
			<SearchRows<V>
				groups={props.groups}
				highlight={highlight}
				several={props.several}
				current={props.current?.value}
			/>
		</Scroller>
	) : (
		(group: SearchGroup<V>) => (
			<Combobox.Group
				key={group.label ?? ""}
				items={group.items}
				className={OPTION_STACK}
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
						/>
					)}
				</Combobox.Collection>
			</Combobox.Group>
		)
	);
	const options = (
		<>
			<Combobox.List ref={scroll.ref} aria-label={props.label} className={LIST}>
				{rows}
			</Combobox.List>
			<Combobox.Empty>
				<NoMatches>{flat.length ? words.noMatches : words.noOptions}</NoMatches>
			</Combobox.Empty>
			{props.act ? (
				<PickAct
					act={props.act}
					acting={props.acting}
					done={() => setOpen(false)}
				/>
			) : null}
		</>
	);
	return (
		<Combobox.Root
			inline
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
			inputValue={query}
			onInputValueChange={(next, details) => {
				if (props.several && details.isItemPress) details.cancel();
				else setQuery(next);
			}}
			open={props.open}
			onOpenChange={setOpen}
		>
			{held
				? createPortal(
						<fieldset
							aria-label={props.label}
							className="contents"
							onKeyDown={closeOnEscape}
						>
							{props.searching ? search : null}
							{options}
						</fieldset>,
						held,
					)
				: null}
			{props.raised ? (
				<>
					<Drawer.Trigger
						handle={sheet}
						render={(handed) => props.trigger({ ...handed, role: "combobox" })}
					/>
					<SheetLayer
						tall={props.searching}
						handle={sheet}
						open={props.open}
						onOpen={() => setOpen(true)}
						onClose={() => setOpen(false)}
						focus={typing.current ? input : scroll.holder}
					>
						<SheetHead title={props.label} />
						<Hold node={held} />
					</SheetLayer>
				</>
			) : (
				<Popover.Root open={props.open} onOpenChange={setOpen} modal={false}>
					<Popover.Trigger
						render={(handed) => props.trigger({ ...handed, role: "combobox" })}
					/>
					<Popover.Portal container={container}>
						<Popover.Positioner
							className={POPOVER_POSITIONER}
							anchor={props.anchor ?? props.from}
							align="start"
							sideOffset={() => spacing("gap")}
						>
							<Popover.Popup
								initialFocus={input}
								aria-label={props.label}
								className={cn(POPOVER, LAYER_POPOVER, PICKER_POPOVER, POPUP)}
							>
								<Hold node={held} />
							</Popover.Popup>
						</Popover.Positioner>
					</Popover.Portal>
				</Popover.Root>
			)}
		</Combobox.Root>
	);
}

function Hold(props: { node: HTMLElement | null }) {
	const { node } = props;
	return (
		<div
			className="contents"
			ref={(slot) => {
				if (!slot || !node) return;
				slot.appendChild(node);
				return () => {
					if (node.parentNode === slot) slot.removeChild(node);
				};
			}}
		/>
	);
}
