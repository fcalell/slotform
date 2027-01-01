import { isComposing, matchesShortcut } from "@ui-sdk/core";
import { Popover, PopoverContent, PopoverTrigger } from "@ui-sdk/react/popover";
import { type KeyboardEvent, use, useRef } from "react";
import { UiLocale } from "../../lib/locale.ts";
import { Parent, usePanel } from "../../lib/portal.ts";
import { EndButton } from "../button/end.tsx";
import { ButtonIcon, ButtonText, StatusLine } from "../button/index.tsx";
import { iconButton } from "../button/press.tsx";
import { Checkbox, CheckboxRow } from "../check/index.tsx";
import { Icon } from "../icon/index.tsx";
import { Menu, type MenuItem } from "../menu/index.tsx";
import { PickOne } from "../pick/index.tsx";
import type { GridColumn, GridState } from "./state.ts";

export { type GridColumn, type GridState, useGrid } from "./state.ts";

const TELLS = {
	pressing: "font-semibold text-stone-ink",
	good: "text-done-ink",
	bad: "font-semibold text-failed-ink",
};

function Blank({ className }: { className: string }) {
	return (
		<span aria-hidden className={`block rounded-md bg-pressed ${className}`} />
	);
}

function Cell<Item>({
	item,
	column,
}: {
	item: Item;
	column: GridColumn<Item>;
}) {
	const tell = column.tell?.(item);
	return <span className={tell && TELLS[tell]}>{column.value(item)}</span>;
}

/** The columns that a `Grid` shows, behind one button. It stands after the search of a pane. */
export function GridColumnPicker<Item>({ grid }: { grid: GridState<Item> }) {
	const { labels } = use(UiLocale);
	const { trigger, ref, container, panel } = usePanel();
	return (
		<Popover container={container}>
			<PopoverTrigger
				ref={trigger}
				aria-label={labels.columns}
				title={labels.columns}
				{...iconButton("Columns3")}
			/>
			<PopoverContent
				ref={ref}
				align="end"
				sideOffset={4}
				aria-label={labels.columns}
				className="enter z-20 grid max-h-(--available-height) w-60 overflow-y-auto rounded-2xl bg-page px-4.5 py-1.5 shadow-(--overlay)"
			>
				<Parent value={panel}>
					{grid.columns.slice(1).map(({ key, name }) => (
						<CheckboxRow
							key={key}
							title={name}
							on={grid.shown.some((one) => one.key === key)}
							onChange={(on) => grid.toggle(key, on)}
						/>
					))}
				</Parent>
			</PopoverContent>
		</Popover>
	);
}
function SortPick<Item>({
	grid: { columns, sort, sortBy },
	usual,
}: {
	grid: GridState<Item>;
	usual: string;
}) {
	const { labels } = use(UiLocale);
	return (
		<div className="flex items-center gap-1">
			<div className="min-w-0 flex-1">
				<PickOne
					label={labels.sort}
					options={[
						usual,
						...columns.filter(({ order }) => order).map(({ name }) => name),
					]}
					value={columns.find(({ key }) => key === sort?.key)?.name ?? usual}
					onChange={(name) => {
						const by = columns.find((column) => column.name === name);
						sortBy(by && { key: by.key, down: false });
					}}
				/>
			</div>
			{sort && (
				<ButtonIcon
					icon={sort.down ? "ArrowDown" : "ArrowUp"}
					label={sort.down ? labels.highestFirst : labels.lowestFirst}
					onAct={() => sortBy({ ...sort, down: !sort.down })}
				/>
			)}
		</div>
	);
}

const walk = (event: KeyboardEvent<HTMLElement>) => {
	const by = { ArrowDown: 1, ArrowUp: -1 }[event.key];
	const { target } = event;
	if (
		!by ||
		event.defaultPrevented ||
		isComposing(event) ||
		!matchesShortcut(event.nativeEvent, event.key) ||
		!(target instanceof Element) ||
		target.ariaHasPopup
	)
		return;
	const row = target.closest("tr, li");
	const next = by > 0 ? row?.nextElementSibling : row?.previousElementSibling;
	const kind =
		target.role === "checkbox"
			? "[role=checkbox]"
			: "button:not([role=checkbox])";
	const control = next?.querySelector<HTMLElement>(kind);
	if (!control) return;
	event.preventDefault();
	control.focus();
};

export interface GridProps<Item> {
	grid: GridState<Item>;
	items: readonly Item[];
	/** How many rows a page has. */
	size: number;
	/** What the order without a sorted column is called, such as "Newest first". */
	usual: string;
	/** The ids of the rows that the person chose. */
	chosen: readonly string[];
	/** The id of the row that is open. */
	current?: string;
	/** What is wrong with a row, under its name. */
	warned?: (item: Item) => string | undefined;
	/** The rows are on their way. */
	waiting?: boolean;
	actsOf: (item: Item) => readonly MenuItem[];
	onChosen: (ids: string[]) => void;
	onOpen: (id: string) => void;
}

/** A large table with pages, whose rows are sorted, chosen and opened. In little room it is a list. */
export function Grid<Item extends { id: string }>({
	grid,
	items,
	size,
	usual,
	chosen,
	current,
	warned,
	waiting,
	actsOf,
	onChosen,
	onOpen,
}: GridProps<Item>) {
	const { labels } = use(UiLocale);
	const { label, sort, sortBy, shown, setPage } = grid;
	const pressed = useRef<string>(undefined);
	const [first, ...rest] = shown;
	const total = items.length;
	const page = Math.min(grid.page, Math.max(0, Math.ceil(total / size) - 1));
	const from = page * size;
	const last = Math.min(from + size, total);
	const rows = grid.ordered(items).slice(from, last);
	const picked = new Set(chosen);
	const every = rows.length > 0 && rows.every(({ id }) => picked.has(id));
	const some = !every && rows.some(({ id }) => picked.has(id));
	const choose = (ids: readonly string[], on: boolean) => {
		const others = chosen.filter((id) => !ids.includes(id));
		onChosen(on ? [...others, ...ids] : others);
	};
	const one = (id: string, on: boolean, range: boolean) => {
		const ids = rows.map((row) => row.id);
		const ends = [ids.indexOf(pressed.current ?? ""), ids.indexOf(id)];
		pressed.current = id;
		choose(
			range && !ends.includes(-1)
				? ids.slice(Math.min(...ends), Math.max(...ends) + 1)
				: [id],
			on,
		);
	};
	if (!first) return null;
	return (
		<section aria-label={label} className="data-grid @container/grid">
			<div className="mb-3 @min-[640px]/grid:hidden">
				<SortPick grid={grid} usual={usual} />
			</div>
			<div className="sf-frame hidden overflow-x-auto @min-[640px]/grid:block">
				<table
					aria-busy={waiting}
					className="w-full border-separate border-spacing-0 text-small tabular-nums [&_tr:last-child>td:first-child]:rounded-bl-(--frame-inner-radius) [&_tr:last-child>td:last-child]:rounded-br-(--frame-inner-radius)"
				>
					<thead>
						<tr className="text-ink-2">
							<th className="w-10 ps-(--inset) text-left">
								<Checkbox
									label={labels.chooseRows}
									on={every}
									some={some}
									disabled={waiting}
									onChange={(on) =>
										choose(
											rows.map(({ id }) => id),
											on,
										)
									}
								/>
							</th>
							{shown.map(({ key, name, end, order }) => {
								const by = sort?.key === key ? sort : undefined;
								return (
									<th
										key={key}
										aria-sort={by && (by.down ? "descending" : "ascending")}
										className={`h-10 px-2 font-normal ${end ? "text-right" : "text-left"}`}
									>
										{order ? (
											<button
												type="button"
												onClick={() =>
													sortBy(by?.down ? undefined : { key, down: !!by })
												}
												className={`group inline-flex items-center gap-1 align-middle whitespace-nowrap rounded-md hover:text-ink ${end ? "flex-row-reverse" : ""} ${by ? "font-semibold text-ink" : ""}`}
											>
												{name}
												<span
													className={`*:size-3.5! ${by ? "" : "opacity-0 group-hover:opacity-60 group-focus-visible:opacity-60"}`}
												>
													<Icon
														name={by?.down ? "ArrowDown" : "ArrowUp"}
														line="strong"
													/>
												</span>
											</button>
										) : (
											<span className="whitespace-nowrap">{name}</span>
										)}
									</th>
								);
							})}
							<th className="w-12">
								<span className="sr-only">{labels.actions}</span>
							</th>
						</tr>
					</thead>
					<tbody onKeyDown={walk}>
						{waiting
							? Array.from({ length: size }, (_, index) => (
									<tr key={index} className="late">
										<td className="h-11 ps-(--inset) frame-rule">
											<Blank className="size-4.5" />
										</td>
										{shown.map(({ key, end }) => (
											<td key={key} className="px-2 frame-rule">
												<Blank
													className={`h-3 ${end ? "ml-auto w-14" : index % 2 ? "w-24" : "w-32"}`}
												/>
											</td>
										))}
										<td className="frame-rule" />
									</tr>
								))
							: rows.map((item) => {
									const on = picked.has(item.id);
									const name = first.value(item);
									const warning = warned?.(item);
									return (
										<tr
											key={item.id}
											aria-selected={on}
											aria-current={current === item.id || undefined}
											onClick={(event) => {
												if (
													event.target instanceof Element &&
													event.currentTarget.contains(event.target) &&
													!event.target.closest("label, button")
												)
													onOpen(item.id);
											}}
											className={`cursor-pointer *:transition-colors ${on || current === item.id ? "*:bg-surface" : "hover:*:bg-surface/60"}`}
										>
											<td className="h-11 ps-(--inset) frame-rule">
												<Checkbox
													label={labels.chooseItem(name)}
													on={on}
													onChange={(next, range) => one(item.id, next, range)}
												/>
											</td>
											<td className="px-2 text-body frame-rule">
												<button
													type="button"
													onClick={() => onOpen(item.id)}
													className="whitespace-nowrap rounded-md text-left font-medium text-ink"
												>
													{name}
												</button>
												{warning && (
													<span className="block pb-1.5 text-failed-ink text-small">
														{warning}
													</span>
												)}
											</td>
											{rest.map((column) => (
												<td
													key={column.key}
													className={`max-w-56 truncate px-2 text-ink-2 frame-rule ${column.end ? "text-right" : ""}`}
												>
													<Cell item={item} column={column} />
												</td>
											))}
											<td className="pe-(--inset) text-right frame-rule">
												<Menu
													label={labels.actionsFor(name)}
													items={actsOf(item)}
												/>
											</td>
										</tr>
									);
								})}
					</tbody>
				</table>
			</div>
			<ul
				onKeyDown={walk}
				className="-mx-(--row-inset) grid @min-[640px]/grid:hidden"
			>
				{rows.map((item) => {
					const on = picked.has(item.id);
					const name = first.value(item);
					const end = rest.find((column) => column.end);
					const warning = warned?.(item);
					return (
						<li
							key={item.id}
							className={`flex items-start gap-3 rounded-xl px-(--row-inset) py-2.5 text-body ${on || current === item.id ? "bg-surface" : ""}`}
						>
							<span className="flex h-6 items-center">
								<Checkbox
									label={labels.chooseItem(name)}
									on={on}
									onChange={(next, range) => one(item.id, next, range)}
								/>
							</span>
							<button
								type="button"
								onClick={() => onOpen(item.id)}
								className="flex min-w-0 flex-1 gap-3 text-left"
							>
								<span className="min-w-0 flex-1">
									<span className="block truncate font-medium text-ink">
										{name}
									</span>
									<span className="block text-pretty text-ink-2 text-small">
										{rest
											.filter((column) => !column.end)
											.map((column, index) => (
												<span key={column.key}>
													{index > 0 && ", "}
													<Cell item={item} column={column} />
												</span>
											))}
									</span>
									{warning && (
										<span className="block text-failed-ink text-small">
											{warning}
										</span>
									)}
								</span>
								{end && (
									<span className="shrink-0 text-ink-2 text-small leading-6 tabular-nums">
										<Cell item={item} column={end} />
									</span>
								)}
							</button>
						</li>
					);
				})}
			</ul>
			{total > size && !waiting && (
				<div className="mt-2">
					<StatusLine text={labels.pageRange(from + 1, last, total)}>
						<span className="flex">
							{(
								[
									["ChevronLeft", labels.previousPage, page === 0, -1],
									["ChevronRight", labels.nextPage, last >= total, 1],
								] as const
							).map(([icon, name, ended, by]) => (
								<EndButton
									key={icon}
									icon={icon}
									label={name}
									ended={ended}
									onPress={() => setPage(page + by)}
									className="size-11 hover:bg-surface @min-[900px]/app:size-9"
								/>
							))}
						</span>
					</StatusLine>
				</div>
			)}
		</section>
	);
}

/** How many rows are chosen, with the ways to choose all or none. It stands over the acts at the foot of a pane. */
export function ChosenLine({
	chosen,
	total,
	onAll,
	onNone,
}: {
	chosen: number;
	total: number;
	onAll: () => void;
	onNone: () => void;
}) {
	const { labels } = use(UiLocale);
	return (
		<StatusLine text={labels.selection(chosen, total)}>
			{chosen < total && (
				<ButtonText label={labels.chooseAll(total)} onAct={onAll} />
			)}
			<ButtonText label={labels.clear} onAct={onNone} />
		</StatusLine>
	);
}
