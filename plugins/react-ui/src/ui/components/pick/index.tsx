import type { IconName } from "@slotform/ui-core/descriptors";
import { type ReactNode, type Ref, use, useId, useState } from "react";
import { useHeld, useHeldSet } from "../../lib/act.ts";
import { UiLocale } from "../../lib/locale.ts";
import { Drop, Opener, type Opens } from "../../lib/opener.tsx";
import { Choices, OptionList, ranked } from "../../lib/options.tsx";
import { Rove } from "../../lib/rove.ts";
import { textButton } from "../button/press.tsx";
import { Icon, type Leading, leadingOf } from "../icon/index.tsx";
import { Body, LINE, ROW, Slot } from "../row/body.tsx";
import type { RowProps } from "../row/index.tsx";

/** One thing to choose. */
export interface PickOption {
	id: string;
	title: string;
	line?: string;
	fact?: string;
	icon?: Leading;
	/** A `Tag` after the title. */
	tag?: ReactNode;
	/** It shows, and its line says why it cannot be chosen. */
	locked?: boolean;
}

/** Options under one title. */
export interface PickGroup {
	title?: string;
	options: readonly PickOption[];
}

const FEW = 7;

type Picking = {
	label: string;
	note?: string;
	groups: readonly PickGroup[];
	chosen: readonly string[];
	many?: boolean;
	find?: string;
	free?: (text: string) => string | undefined;
	make?: { title: string; onMake: (text: string) => void };
	none?: string;
	/** Hears what is searched for. The groups are then the answer to it, and the list leaves out none of them. */
	onFind?: (text: string) => void;
	/** The new choice shows while a promise that it returns is open, and goes back if it fails. */
	onPick: (id: string) => unknown;
	onFree?: (text: string) => unknown;
};

function usePicking({ chosen, many, onPick, onFree }: Picking) {
	const { value, pending, change } = useHeldSet(chosen, many ?? false);
	return {
		held: value === chosen ? undefined : value,
		picking: {
			chosen: value,
			pending,
			onPick: (id: string) => change(id, () => onPick(id)),
			onFree: onFree && ((text: string) => change(text, () => onFree(text))),
		},
	};
}

function Panel({
	ref,
	label,
	note,
	groups,
	chosen,
	pending,
	many,
	find: givenFind,
	free,
	make,
	none,
	onFind,
	onPick,
	onFree,
	onClose,
}: Picking & {
	ref?: Ref<HTMLDivElement>;
	pending?: ReadonlySet<string>;
	onClose: () => void;
}) {
	const { labels } = use(UiLocale);
	const find = givenFind ?? labels.search;
	const [text, setText] = useState("");
	const searchId = useId();
	const search = (next: string) => {
		setText(next);
		onFind?.(next.trim());
	};
	const found = onFind ? groups : ranked(groups, text);
	const rows = found.flatMap((group) => group.options);
	const said = text.trim();
	const title =
		said && onFree && !pending?.has(said) ? free?.(said) : undefined;
	let own: PickOption | undefined;
	if (title) {
		let id = rows.length === 0 ? `${searchId}-only` : searchId;
		while (
			chosen.includes(id) ||
			pending?.has(id) ||
			rows.some((one) => one.id === id)
		)
			id += "-";
		own = { id, title };
		rows.push(own);
	}
	const pick = (id: string) => {
		if (id === own?.id) onFree?.(said);
		else onPick(id);
		if (many) search("");
		else onClose();
	};
	const count = groups.reduce((sum, { options }) => sum + options.length, 0);
	const searches = onFree !== undefined || onFind !== undefined || count > FEW;
	const empty =
		said && (!onFind || none === undefined)
			? labels.noResults(said)
			: (none ?? labels.nothingHere);
	return (
		<Choices.Root
			rows={rows}
			chosen={chosen}
			pending={pending}
			many={many}
			search={searches}
			query={text}
			onPick={pick}
		>
			<div ref={ref} className="flex min-h-0 flex-col">
				{note && (
					<p className="shrink-0 text-pretty px-4.5 pt-3 pb-1.5 text-ink-2 text-small">
						{note}
					</p>
				)}
				{searches ? (
					<label
						htmlFor={searchId}
						className="flex h-12 shrink-0 items-center gap-3 border-surface border-b-2 px-4.5 @min-[900px]/app:h-11"
					>
						<span className="text-ink-2">
							<Icon name="Search" />
						</span>
						<Choices.Input
							id={searchId}
							role="combobox"
							type="text"
							aria-autocomplete="list"
							aria-label={`${find}: ${label}`}
							placeholder={find}
							value={text}
							onChange={(event) => search(event.target.value)}
							className="h-full min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-3"
						/>
					</label>
				) : null}
				<div className="max-h-80 min-h-0 overflow-y-auto p-1.5">
					<OptionList
						label={label}
						groups={found}
						chosen={chosen}
						many={many}
						query={text}
						own={own}
					/>
					{rows.length === 0 && (
						<p className="px-3 py-2 text-body text-ink-2">{empty}</p>
					)}
				</div>
				{make && (
					<div className="shrink-0 border-surface border-t-2 p-1.5">
						<button
							type="button"
							onClick={() => {
								make.onMake(said);
								onClose();
							}}
							className="flex min-h-(--control-height) w-full items-center gap-3 rounded-xl px-3 text-left text-body text-ink-2 transition-colors hover:bg-surface hover:text-ink"
						>
							<Slot>
								<Icon name="Plus" />
							</Slot>
							{make.title}
						</button>
					</div>
				)}
			</div>
		</Choices.Root>
	);
}

/** A field that opens a list. A long list can be searched. */
export function Pick({
	icon,
	value,
	line,
	empty,
	wrong,
	opens,
	...picking
}: Picking & {
	icon?: Leading;
	value?: ReactNode;
	line?: string;
	empty?: string;
	wrong?: boolean;
	opens?: Opens;
}) {
	const { held, picking: heard } = usePicking(picking);
	const options = held?.map(
		(id) =>
			picking.groups
				.flatMap(({ options }) => options)
				.find((option) => option.id === id) ?? { id, title: id },
	);
	const [first]: readonly PickOption[] = options ?? [];
	return (
		<Opener
			label={picking.label}
			icon={icon && (first?.icon ?? icon)}
			value={
				options
					? options.map(({ title }) => title).join(", ") || undefined
					: value
			}
			line={options ? line && first?.line : line}
			empty={empty}
			wrong={wrong}
			opens={opens}
		>
			{(close) => <Panel {...picking} {...heard} onClose={close} />}
		</Opener>
	);
}

const plain = (options: readonly string[], title?: string): PickGroup[] =>
	options.length === 0
		? []
		: [{ title, options: options.map((one) => ({ id: one, title: one })) }];

/** One of a few words. */
export function PickOne({
	label,
	options,
	value,
	onChange,
}: {
	label: string;
	options: readonly string[];
	value?: string;
	/** The new word shows while a promise that it returns is open, and goes back if it fails. */
	onChange: (value: string) => unknown;
}) {
	return (
		<Pick
			label={label}
			groups={plain(options)}
			chosen={value ? [value] : []}
			value={value}
			onPick={onChange}
		/>
	);
}

/** Toggles one value. Adding follows option order, then keeps unlisted values in their previous order. */
export const turned = (
	options: readonly string[],
	values: readonly string[],
	one: string,
) =>
	values.includes(one)
		? values.filter((old) => old !== one)
		: [
				...options.filter((old) => old === one || values.includes(old)),
				...values.filter((old) => !options.includes(old)),
			];

type InRow = {
	icon: RowProps["icon"];
	title: string;
	/** One or two lines under the title. */
	line?: string;
	weight?: RowProps["weight"];
	/** What the fact means. */
	tell?: RowProps["tell"];
	/** What stands above the list. */
	note?: string;
	/** Words, or options with an id and a title of their own. */
	options: readonly (string | PickOption)[];
};

const optionOf = (one: string | PickOption): PickOption =>
	typeof one === "string" ? { id: one, title: one } : one;

function RowOpener({
	fact,
	children,
	...row
}: Omit<InRow, "options" | "note"> & {
	fact: ReactNode;
	children: (close: () => void) => ReactNode;
}) {
	return (
		<Drop
			label={row.title}
			opens="end"
			button={(open) => ({
				className: `${ROW} ${open ? "bg-surface" : "hover:bg-surface"}`,
				children: (
					<Body
						{...row}
						fact={fact}
						end={
							<span className="-mr-1">
								<Icon name="ChevronsUpDown" size="small" />
							</span>
						}
					/>
				),
			})}
		>
			{children}
		</Drop>
	);
}

/** A row whose fact is one of a few options. A press opens the list under it. */
export function SelectRow({
	note,
	options,
	value,
	fact,
	onChange,
	...row
}: InRow & {
	/** The id of the chosen option. */
	value: string;
	/** What the row says of the chosen option, in place of its title. */
	fact?: (chosen: PickOption) => ReactNode;
	/** The row shows the new option while a promise that it returns is open, and goes back if it fails. */
	onChange: (value: string) => unknown;
}) {
	const all = options.map(optionOf);
	const [now, hold] = useHeld(value);
	const chosen = all.find(({ id }) => id === now) ?? { id: now, title: now };
	return (
		<RowOpener {...row} fact={fact ? fact(chosen) : chosen.title}>
			{(close) => (
				<Panel
					label={row.title}
					note={note}
					groups={[{ options: all }]}
					chosen={[now]}
					onPick={(next) => {
						if (next !== now) hold(next, () => onChange(next));
					}}
					onClose={close}
				/>
			)}
		</RowOpener>
	);
}

type Multiple = InRow & {
	/** The ids of the chosen options. */
	values: readonly string[];
	/** What the row says when nothing is chosen. */
	none?: string;
};

type Replace = {
	/** Saves the whole selection. A refused save rolls back the replacement. */
	onChange: (values: string[]) => unknown;
	onPick?: never;
};

type Choose = {
	/** Saves the pressed option and its new state. Only that option waits for the save and rolls back on failure. */
	onPick: (id: string, selected: boolean) => unknown;
	onChange?: never;
};

/** A row for multiple choices. Use onChange for a replacement or onPick for independent saves. */
export function SelectRowMulti(props: Multiple & (Replace | Choose)) {
	if (props.onPick) return <Independent {...props} />;
	return <Replacement {...props} />;
}

function Independent({ values, onPick, ...row }: Multiple & Choose) {
	const { value, pending, change } = useHeldSet(values, true);
	const pick = (id: string) => {
		const selected = !values.includes(id);
		change(id, () => onPick(id, selected));
	};
	return <ChoicesRow {...row} values={value} pending={pending} onPick={pick} />;
}

function Replacement({ values, onChange, ...row }: Multiple & Replace) {
	const [now, hold] = useHeld(values);
	const pick = (id: string) => {
		const next = turned(
			row.options.map((one) => optionOf(one).id),
			now,
			id,
		);
		hold(next, () => onChange(next));
	};
	return <ChoicesRow {...row} values={now} onPick={pick} />;
}

function ChoicesRow({
	note,
	options,
	values,
	none: givenNone,
	onPick,
	pending,
	...row
}: Multiple & {
	onPick: Picking["onPick"];
	pending?: ReadonlySet<string>;
}) {
	const { labels } = use(UiLocale);
	const none = givenNone ?? labels.none;
	const all = options.map(optionOf);
	const said = all.filter(({ id }) => values.includes(id));
	return (
		<RowOpener
			{...row}
			fact={
				<span className="max-w-56 truncate">
					{said.map(({ title }) => title).join(", ") || none}
				</span>
			}
		>
			{(close) => (
				<Panel
					many
					label={row.title}
					note={note}
					groups={[{ options: all }]}
					chosen={values}
					pending={pending}
					onPick={onPick}
					onClose={close}
				/>
			)}
		</RowOpener>
	);
}

/** The last row of a list, which opens the things that can be added to it. */
export function PickMore({
	title,
	...picking
}: Picking & {
	/** What the row says, such as “Add a room”. */
	title: string;
}) {
	const { picking: heard } = usePicking(picking);
	return (
		<Drop
			label={picking.label}
			opens="full"
			button={(open) => ({
				className: `${LINE} items-center text-ink-2 hover:bg-surface ${open ? "bg-surface" : ""}`,
				children: (
					<>
						<Slot>
							<Icon name="Plus" />
						</Slot>
						{title}
					</>
				),
			})}
		>
			{(close) => <Panel {...picking} {...heard} onClose={close} />}
		</Drop>
	);
}
/** One place that something comes from. It acts at once, or opens a list. */
export interface PickSource {
	key: string;
	icon: Leading;
	title: string;
	line: string;
	onAct?: () => unknown;
	list?: Picking;
}

function Sources({
	label,
	sources,
	close,
}: {
	label: string;
	sources: readonly PickSource[];
	close: () => void;
}) {
	const [at, setAt] = useState<string>();
	const current = sources.find((one) => one.key === at)?.list;
	if (current) return <SourceList list={current} onClose={close} />;
	return (
		<Rove.Root vertical>
			<div
				role="menu"
				aria-label={label}
				className="min-h-0 overflow-y-auto p-1.5"
			>
				{sources.map(({ key, icon, title, line, onAct, list }) => (
					<Rove.Item
						key={key}
						value={key}
						type="button"
						role="menuitem"
						onClick={() => {
							if (list) {
								list.onFind?.("");
								setAt(key);
								return;
							}
							close();
							onAct?.();
						}}
						className="flex w-full gap-3 rounded-xl px-3 py-2 text-left outline-none transition-colors hover:bg-surface focus-visible:bg-surface"
					>
						<Slot>{leadingOf(icon)}</Slot>
						<span className="min-w-0 flex-1">
							<span className="block text-body text-ink">{title}</span>
							<span className="block text-pretty text-ink-2 text-small">
								{line}
							</span>
						</span>
					</Rove.Item>
				))}
			</div>
		</Rove.Root>
	);
}

function focusSource(panel: HTMLDivElement | null) {
	panel
		?.querySelector<HTMLElement>('input,[role="option"][tabindex="0"]')
		?.focus({ preventScroll: true });
}

function SourceList({ list, onClose }: { list: Picking; onClose: () => void }) {
	const { picking } = usePicking(list);
	return <Panel {...list} {...picking} ref={focusSource} onClose={onClose} />;
}

/** A button that asks first where something comes from, such as this device or a library. */
export function PickFrom({
	icon,
	label,
	sources,
}: {
	icon: IconName;
	label: string;
	sources: readonly PickSource[];
}) {
	return (
		<Drop
			label={label}
			opens="end"
			button={(open) => textButton({ icon, label }, open)}
		>
			{(close) => <Sources label={label} sources={sources} close={close} />}
		</Drop>
	);
}
