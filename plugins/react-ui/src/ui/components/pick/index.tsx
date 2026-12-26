import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { useHeld } from "../../lib/act.ts";
import { OptionList, useOptions } from "../../lib/options.tsx";
import { usePopover } from "../../lib/popover.ts";
import { Icon, type Leading, leadingOf } from "../icon/index.tsx";
import { Row, type RowProps } from "../row/index.tsx";
import { useSetting } from "../setting/index.tsx";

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

const CONTROL =
	"min-h-11 w-full rounded-xl bg-surface px-3 text-body text-ink @min-[900px]/app:min-h-9";

function Slot({ children }: { children: ReactNode }) {
	return (
		<span className="relative top-px flex h-6 w-4.5 shrink-0 items-center justify-center text-ink-2">
			{children}
		</span>
	);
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
	/** The new choice shows while a promise that it returns is open, and goes back if it fails. */
	onPick: (id: string) => unknown;
	onFree?: (text: string) => unknown;
};

function usePicking({ chosen, many, onPick, onFree }: Picking) {
	const [now, hold] = useHeld(chosen);
	const after = (one: string) => {
		if (!many) return [one];
		return now.includes(one) ? now.filter((old) => old !== one) : [...now, one];
	};
	return {
		held: now === chosen ? undefined : now,
		picking: {
			chosen: now,
			onPick: (id: string) => hold(after(id), () => onPick(id)),
			onFree:
				onFree && ((text: string) => hold(after(text), () => onFree(text))),
		},
	};
}

function Panel({
	label,
	note,
	groups,
	chosen,
	many,
	find = "Search",
	free,
	make,
	none,
	onPick,
	onFree,
	onClose,
}: Picking & { onClose: () => void }) {
	const [text, setText] = useState("");
	const pick = (id: string) => {
		onPick(id);
		if (many) setText("");
		else onClose();
	};
	const list = useOptions({ groups, find: text, onPick: pick });
	const listed = useId();
	const here = list.flat[list.now];
	const lists = {
		role: "combobox",
		"aria-expanded": true,
		"aria-controls": listed,
		"aria-activedescendant": here && `${listed}-${here.id}`,
	} as const;
	const said = text.trim();
	const own = said && onFree ? free?.(said) : undefined;
	const use = () => {
		onFree?.(said);
		if (many) setText("");
		else onClose();
	};
	const count = groups.reduce((sum, { options }) => sum + options.length, 0);
	const searches = onFree !== undefined || count > FEW;
	return (
		<div>
			{note && (
				<p className="text-pretty px-4.5 pt-3 pb-1.5 text-ink-2 text-small">
					{note}
				</p>
			)}
			{searches ? (
				<label className="flex h-12 items-center gap-3 border-surface border-b-2 px-4.5 @min-[900px]/app:h-11">
					<span className="text-ink-2">
						<Icon name="Search" />
					</span>
					<input
						{...lists}
						ref={(input) => input?.focus({ preventScroll: true })}
						type="text"
						aria-autocomplete="list"
						aria-label={`${find}: ${label}`}
						placeholder={find}
						value={text}
						onChange={(event) => {
							setText(event.target.value);
							list.setAt(0);
						}}
						onKeyDown={(event) => {
							if (event.key === "Enter" && own && list.flat.length === 0) {
								event.preventDefault();
								use();
								return;
							}
							list.onKey(event);
						}}
						className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-3"
					/>
				</label>
			) : (
				<button
					{...lists}
					type="button"
					aria-label={label}
					ref={(button) => button?.focus({ preventScroll: true })}
					onKeyDown={list.onKey}
					className="sr-only"
				/>
			)}
			<div className="max-h-80 overflow-y-auto p-1.5">
				<OptionList
					id={listed}
					label={label}
					list={list}
					chosen={chosen}
					many={many}
					onPick={pick}
				/>
				{own && (
					<button
						type="button"
						onClick={use}
						className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-body text-ink transition-colors hover:bg-surface @min-[900px]/app:min-h-9 ${list.flat.length === 0 ? "bg-surface" : ""}`}
					>
						<span className="min-w-0 flex-1 truncate">{own}</span>
					</button>
				)}
				{list.flat.length === 0 && !own && (
					<p className="px-3 py-2 text-body text-ink-2">
						{said ? `No results for “${said}”.` : (none ?? "Nothing here yet.")}
					</p>
				)}
			</div>
			{make && (
				<div className="border-surface border-t-2 p-1.5">
					<button
						type="button"
						onClick={() => {
							make.onMake(said);
							onClose();
						}}
						className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-body text-ink-2 transition-colors hover:bg-surface hover:text-ink @min-[900px]/app:min-h-9"
					>
						<Slot>
							<Icon name="Plus" />
						</Slot>
						{make.title}
					</button>
				</div>
			)}
		</div>
	);
}

const WIDTHS = {
	full: "inset-x-0",
	start: "left-0 w-max min-w-full max-w-88",
	end: "right-0 w-88 max-w-[88cqw]",
};

function Drop({
	label,
	opens,
	children,
}: {
	label: string;
	opens: keyof typeof WIDTHS;
	children: ReactNode;
}) {
	const box = useRef<HTMLSpanElement>(null);
	useEffect(() => {
		box.current?.scrollIntoView({ block: "nearest" });
	}, []);
	return (
		<span
			ref={box}
			role="dialog"
			aria-label={label}
			className={`enter absolute top-full z-30 mt-1 block scroll-my-10 overflow-hidden rounded-2xl bg-page shadow-(--overlay) ${WIDTHS[opens]}`}
		>
			{children}
		</span>
	);
}

function Opener({
	label,
	icon,
	value,
	line,
	empty = "Choose",
	wrong,
	opens = "full",
	list,
	children,
}: {
	label?: string;
	icon?: Leading;
	value?: ReactNode;
	line?: string;
	empty?: string;
	wrong?: boolean;
	opens?: keyof typeof WIDTHS;
	list?: boolean;
	children: (close: () => void) => ReactNode;
}) {
	const { open, setOpen, box } = usePopover();
	const setting = useSetting();
	const name = label ?? setting.label;
	return (
		<span ref={box} className="relative block min-w-0">
			<button
				type="button"
				aria-label={name}
				aria-haspopup={list ? "listbox" : "dialog"}
				aria-expanded={open}
				onClick={() => setOpen(!open)}
				className={`${CONTROL} flex gap-2.5 text-left transition-colors hover:bg-pressed ${line ? "items-start py-2.5" : "items-center py-1.5"} ${open ? "bg-pressed" : ""} ${(wrong ?? setting.wrong) ? "outline-2 outline-failed" : ""}`}
			>
				{icon && <Slot>{leadingOf(icon)}</Slot>}
				<span className="min-w-0 flex-1">
					<span
						className={`block truncate ${value ? "" : "text-ink-3"} ${line ? "font-semibold" : ""}`}
					>
						{value ?? empty}
					</span>
					{line && (
						<span className="line-clamp-2 text-pretty text-ink-2 text-small">
							{line}
						</span>
					)}
				</span>
				<span className="flex h-6 shrink-0 items-center">
					<span className="-mr-0.5 text-ink-3">
						<Icon name="ChevronsUpDown" size="small" />
					</span>
				</span>
			</button>
			{open && (
				<Drop label={name} opens={opens}>
					{children(() => setOpen(false))}
				</Drop>
			)}
		</span>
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
	opens?: keyof typeof WIDTHS;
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
			list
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

/** The values after one of them is put in or taken out, in the order of the options. */
export const turned = (
	options: readonly string[],
	values: readonly string[],
	one: string,
) =>
	values.includes(one)
		? values.filter((old) => old !== one)
		: options.filter((old) => old === one || values.includes(old));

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
	const { open, setOpen, box } = usePopover();
	return (
		<span ref={box} className="relative block">
			<Row
				{...row}
				chosen={open || undefined}
				expanded={open}
				fact={
					<>
						{fact}
						<span className="-mr-1">
							<Icon name="ChevronsUpDown" size="small" />
						</span>
					</>
				}
				onOpen={() => setOpen(!open)}
			/>
			{open && (
				<Drop label={row.title} opens="end">
					{children(() => setOpen(false))}
				</Drop>
			)}
		</span>
	);
}

/** A row whose fact is one of a few options. A press opens the list under it. */
export function PickRow({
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

/** A row whose fact is any number of the options. The list stays open until the person leaves it. */
export function ManyRow({
	note,
	options,
	values,
	none = "None",
	onChange,
	...row
}: InRow & {
	/** The ids of the chosen options. */
	values: readonly string[];
	/** What the row says when nothing is chosen. */
	none?: string;
	/** The row shows the new options while a promise that it returns is open, and goes back if it fails. */
	onChange: (values: string[]) => unknown;
}) {
	const all = options.map(optionOf);
	const [now, hold] = useHeld(values);
	const said = all.filter(({ id }) => now.includes(id));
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
					chosen={now}
					onPick={(one) => {
						const next = turned(
							all.map(({ id }) => id),
							now,
							one,
						);
						hold(next, () => onChange(next));
					}}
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
	const { open, setOpen, box } = usePopover();
	const { picking: heard } = usePicking(picking);
	return (
		<span ref={box} className="relative block">
			<button
				type="button"
				aria-haspopup="listbox"
				aria-expanded={open}
				onClick={() => setOpen(!open)}
				className={`-mx-3 flex min-h-11 w-[calc(100%+1.5rem)] items-center gap-3 rounded-xl px-3 text-left text-body text-ink-2 transition-colors hover:bg-surface @min-[900px]/app:min-h-10 ${open ? "bg-surface" : ""}`}
			>
				<Slot>
					<Icon name="Plus" />
				</Slot>
				{title}
			</button>
			{open && (
				<Drop label={picking.label} opens="full">
					<Panel {...picking} {...heard} onClose={() => setOpen(false)} />
				</Drop>
			)}
		</span>
	);
}
