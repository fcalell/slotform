import {
	type KeyboardEvent,
	type ReactNode,
	useEffect,
	useRef,
	useState,
} from "react";
import { useHeldDraft } from "../../lib/act.ts";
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
const SHOWN = 60;

const scoreOf = (
	{ title, line = "" }: PickOption,
	group: string,
	find: string,
) => {
	const name = title.toLowerCase();
	if (name.startsWith(find)) return 3;
	if (name.includes(find)) return 2;
	return find.length > 2 && `${line} ${group}`.toLowerCase().includes(find)
		? 1
		: 0;
};

function useOptions({
	groups,
	find,
	onPick,
}: {
	groups: readonly PickGroup[];
	find: string;
	onPick: (id: string) => void;
}) {
	const [at, setAt] = useState(0);
	const wanted = find.trim().toLowerCase();
	const found = groups
		.map(({ title, options }) => ({
			title,
			ranked: options
				.map((one) => ({
					one,
					score: wanted ? scoreOf(one, title ?? "", wanted) : 1,
				}))
				.filter(({ score }) => score > 0)
				.sort((a, b) => b.score - a.score),
		}))
		.filter(({ ranked }) => ranked.length > 0)
		.sort((a, b) => (b.ranked[0]?.score ?? 0) - (a.ranked[0]?.score ?? 0))
		.map(({ title, ranked }) => ({
			title,
			options: ranked.map(({ one }) => one),
		}));
	const flat = found.flatMap(({ options }) => options).slice(0, SHOWN);
	const now = Math.min(at, Math.max(0, flat.length - 1));
	const onKey = (event: KeyboardEvent) => {
		if (event.key === "ArrowDown" || event.key === "ArrowUp") {
			event.preventDefault();
			const by = event.key === "ArrowDown" ? 1 : -1;
			setAt((now + by + flat.length) % Math.max(1, flat.length));
			return true;
		}
		const one = flat[now];
		if (event.key !== "Enter" || !one) return false;
		event.preventDefault();
		if (!one.locked) onPick(one.id);
		return true;
	};
	return { found, flat, now, wanted, setAt, onKey };
}

function OptionList({
	label,
	list: { found, flat, now, wanted },
	chosen,
	many,
	onPick,
}: {
	label: string;
	list: ReturnType<typeof useOptions>;
	chosen: readonly string[];
	many?: boolean;
	onPick: (id: string) => void;
}) {
	const active = useRef<HTMLButtonElement>(null);
	const id = flat[now]?.id;
	useEffect(() => {
		if (id) active.current?.scrollIntoView({ block: "nearest" });
	}, [id]);
	const total = found.reduce((sum, { options }) => sum + options.length, 0);
	const shown = found
		.map(({ title, options }) => ({
			title,
			rows: options.filter((one) => flat.includes(one)),
		}))
		.filter(({ rows }) => rows.length > 0);
	return (
		<div role="listbox" aria-label={label} aria-multiselectable={many}>
			{shown.map(({ title, rows }) => (
				<div key={title ?? ""} className="not-first:mt-2">
					{title && (
						<p className="px-3 pt-1 pb-0.5 text-ink-3 text-small">{title}</p>
					)}
					{rows.map((one) => {
						const on = chosen.includes(one.id);
						const here = one.id === id;
						return (
							<button
								key={one.id}
								ref={here ? active : undefined}
								type="button"
								role="option"
								aria-selected={on}
								aria-disabled={one.locked}
								tabIndex={-1}
								onPointerDown={(event) => event.preventDefault()}
								onClick={() => !one.locked && onPick(one.id)}
								className={`flex min-h-11 w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left text-body transition-colors @min-[900px]/app:min-h-9 @min-[900px]/app:py-1.5 ${here && (wanted || !on) ? "bg-surface" : "hover:bg-surface"}`}
							>
								{one.icon && <Slot>{leadingOf(one.icon)}</Slot>}
								<span className="min-w-0 flex-1">
									<span className="flex items-center gap-2">
										<span
											className={`truncate text-ink ${on ? "font-semibold" : ""}`}
										>
											{one.title}
										</span>
										{one.tag}
									</span>
									{one.line && (
										<span
											className={`block text-ink-2 text-small ${one.locked ? "text-pretty" : "truncate"}`}
										>
											{one.line}
										</span>
									)}
								</span>
								{one.fact && (
									<span className="relative top-px flex h-6 shrink-0 items-center text-ink-2 text-small">
										{one.fact}
									</span>
								)}
								<span className="flex h-6 w-4.5 shrink-0 items-center">
									{one.locked ? (
										<span className="text-ink-3">
											<Icon name="Lock" size="small" />
										</span>
									) : (
										on && <Icon name="Check" tone="ink" line="strong" />
									)}
								</span>
							</button>
						);
					})}
				</div>
			))}
			{total > flat.length && (
				<p className="px-3 py-2 text-ink-3 text-small">
					{total - flat.length} more. Type to find them.
				</p>
			)}
		</div>
	);
}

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
	onPick: (id: string) => void;
	onFree?: (text: string) => void;
};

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
						ref={(input) => input?.focus({ preventScroll: true })}
						type="text"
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
					type="button"
					aria-label={label}
					ref={(button) => button?.focus({ preventScroll: true })}
					onKeyDown={list.onKey}
					className="sr-only"
				/>
			)}
			<div className="max-h-80 overflow-y-auto p-1.5">
				<OptionList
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
	return (
		<Opener
			list
			label={picking.label}
			icon={icon}
			value={value}
			line={line}
			empty={empty}
			wrong={wrong}
			opens={opens}
		>
			{(close) => <Panel {...picking} onClose={close} />}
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
	onChange: (value: string) => void;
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
	const draft = useHeldDraft(value);
	const now = draft.painted ? value : draft.value;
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
						if (next !== now) void draft.change(next, () => onChange(next));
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
	const draft = useHeldDraft(values);
	const now = draft.painted ? values : draft.value;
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
						void draft.change(next, () => onChange(next));
					}}
					onClose={close}
				/>
			)}
		</RowOpener>
	);
}
