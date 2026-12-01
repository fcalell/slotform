import { Combobox } from "@base-ui/react/combobox";
import { Drawer } from "@base-ui/react/drawer";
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
import { Icon } from "../../atoms/icon/index.tsx";
import { StatusDot } from "../../atoms/status/dot.tsx";
import type { IconAct } from "../../lib/act.ts";
import { useAct, useHeldDraft } from "../../lib/act.ts";
import { expandedTrigger, rememberOpener } from "../../lib/focus.ts";
import { useQuietGuards } from "../../lib/guards.ts";
import { spacing } from "../../lib/measure.ts";
import { useTouch } from "../../lib/media.ts";
import { follow } from "../../lib/navigate.ts";
import { PortalContainer } from "../../lib/portal.ts";
import { OptionsLine } from "../../lib/read.tsx";
import { Scroller, useScroller, Window } from "../../lib/window.tsx";
import { Avatar } from "../avatar/index.tsx";
import { Chip } from "../chip/index.tsx";
import { SheetHead } from "../sheet/head.tsx";
import { SheetLayer } from "../sheet/layer.tsx";

const POPUP = "flex flex-col max-h-(--available-height) min-w-(--anchor-width)";
const LIST =
	"flex flex-col gap-gap min-h-0 overflow-y-auto overscroll-contain outline-none";
const PRESS = "active:bg-wash-press";
const OPTION_NO_FOCUS = "outline-none";
const KEYBOARD_RING = "outline-2 -outline-offset-2 outline-ring";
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
const SHEET_ROWS = "flex flex-col gap-gap pt-gap pb-pad min-h-0";
const ACT_REGION = "flex flex-col border-t pt-gap";
const ACT_ROW = cn(
	"flex items-center text-start",
	PRESS_WASH,
	"focus-visible:-outline-offset-2",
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
	act?: IconAct | IconLinkAct;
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

/** The pick of one option or several over the options its host reads: the host's trigger opens them in a popover on desktop and in a sheet on touch, a search leading a long list. */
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
	const touch = useTouch();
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
	if (searching || touch)
		view = (
			<PickCombobox
				{...parts}
				current={current}
				chosen={chosen}
				searching={searching}
				touch={touch}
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
		input: {
			onKeyDown: () => {
				keys();
				setLanded(true);
			},
		},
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
		within: { onKeyDown: keys, onPointerMove: pointer },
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
					className={POPOVER_POSITIONER}
					anchor={props.anchor ?? props.from}
					align="start"
					alignItemWithTrigger={false}
					sideOffset={() => spacing("gap")}
				>
					<Select.Popup
						finalFocus={props.from ? () => props.from : undefined}
						onKeyDown={keyboard.within.onKeyDown}
						onPointerMove={keyboard.within.onPointerMove}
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
														optionFocus(state.highlighted, keyboard.keyed),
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
			<OptionFace option={option} chosen={chosen} />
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

function PickCombobox<V extends string | null>(
	props: PickParts<V> & {
		current: Option<V> | undefined;
		chosen: readonly Option<V>[];
		searching: boolean;
		touch: boolean;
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
	const [sheet] = useState(() => Drawer.createHandle<unknown>());
	const [highlight, setHighlight] = useState<{
		index: number;
		reveal: boolean;
	}>();
	const search = (
		<div className={cn(field({}), FIELD_GLYPH, SEARCH)}>
			<Icon name="Search" fit="control" />
			<Combobox.Input
				onKeyDown={keyboard.input.onKeyDown}
				placeholder={words.search}
				aria-label={words.search}
				className={cn(fieldValue({ kind: "search" }), SEARCH_VALUE)}
			/>
		</div>
	);
	const rows = virtual ? (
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
							keyed={keyboard.keyed}
							landed={keyboard.landed}
						/>
					)}
				</Combobox.Collection>
			</Combobox.Group>
		)
	);
	const options = (
		<>
			<Combobox.List
				ref={scroll.ref}
				aria-label={props.label}
				{...keyboard.within}
				className={LIST}
			>
				{rows}
			</Combobox.List>
			<Combobox.Empty>
				<NoMatches>{flat.length ? words.noMatches : words.noOptions}</NoMatches>
			</Combobox.Empty>
			{props.act ? (
				<PickAct
					act={props.act}
					acting={props.acting}
					done={() => props.setOpen(false)}
					onFocus={keyboard.leave}
				/>
			) : null}
		</>
	);
	return (
		<Combobox.Root
			inline={props.touch}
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
			{props.touch ? (
				<>
					<Drawer.Trigger
						handle={sheet}
						render={(handed) => props.trigger(handed)}
					/>
					<SheetLayer
						tall={props.searching}
						handle={sheet}
						open={props.open}
						onOpen={() => props.setOpen(true)}
						onClose={() => props.setOpen(false)}
						focus={scroll.holder}
					>
						<SheetHead title={props.label} />
						<div className={SHEET_ROWS}>
							{props.searching ? (
								<div className={SEARCH_REGION}>{search}</div>
							) : null}
							{options}
						</div>
					</SheetLayer>
				</>
			) : (
				<>
					<Combobox.Trigger render={(handed) => keyboard.trigger(handed)} />
					<Combobox.Portal container={container}>
						<Combobox.Positioner
							className={POPOVER_POSITIONER}
							anchor={props.anchor ?? props.from}
							align="start"
							sideOffset={() => spacing("gap")}
						>
							<Combobox.Popup
								finalFocus={props.from ? () => props.from : undefined}
								aria-label={props.label}
								className={cn(POPOVER, LAYER_POPOVER, PICKER_POPOVER, POPUP)}
							>
								{search}
								{options}
							</Combobox.Popup>
						</Combobox.Positioner>
					</Combobox.Portal>
				</>
			)}
		</Combobox.Root>
	);
}
