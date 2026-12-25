import {
	axisStride,
	type Bar,
	band,
	type ChartSpan,
	type ChartUnit,
	categoryGroups,
	chartHead,
	chartRegions,
	chartScale,
	chartShare,
	currencyOf,
	levelScale,
	levelUnit,
	lifts,
	mark,
	partOf,
	readingsOf,
	spanFlat,
	spanText,
	spanUnit,
	TIME_SPACE,
	timeSpace,
	unitSymbol,
} from "@slotform/ui-core/chart";
import { cn } from "@slotform/ui-core/cn";
import { formatterFor } from "@slotform/ui-core/format";
import { useCollection } from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import type { Datum } from "@slotform/ui-core/read";
import {
	CHART,
	CHART_BAR,
	CHART_BODY,
	CHART_DOT,
	CHART_GRID,
	CHART_HEAD,
	CHART_KEY,
	CHART_KEY_DOT,
	CHART_KEYS,
	CHART_LEVEL,
	CHART_MAIN,
	CHART_MISSING,
	CHART_PARTIAL,
	CHART_SELECTED,
	CHART_TICK_LANE,
	CHART_TOTAL,
	chartBand,
	chartFill,
} from "@slotform/ui-core/roster/bar-chart";
import { FIGURES, text } from "@slotform/ui-core/roster/shared";
import { lineBox, textStrong } from "@slotform/ui-core/roster/text";
import { CHART_SERIES } from "@slotform/ui-core/tokens";
import { VIRTUAL_FROM } from "@slotform/ui-core/window";
import {
	memo,
	type ReactNode,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { useChosenKept } from "../../../lib/chosen-kept.ts";
import type { Closed } from "../../../lib/closed.ts";
import { textSize } from "../../../lib/measure.ts";
import { PAINT_BOX, Painted } from "../../../lib/paint.tsx";
import { FrameBody, FrameLine, stillOf } from "../../../lib/read.tsx";
import { Decoded } from "../../../lib/region.tsx";
import type { VarStyle } from "../../../lib/style.ts";
import { Swap } from "../../../lib/swap.tsx";
import { BAR_CHART_BODY } from "../../../lib/walk-classes.ts";
import { Scroller, useScroller, Window } from "../../../lib/window.tsx";

const STACK = "flex flex-col min-w-0";
const TOTAL = "flex items-baseline";
const HEAD = "flex flex-col";
const KEYS = "flex flex-wrap";
const KEY = "inline-flex items-center";
const DOT = "shrink-0";
const BODY = BAR_CHART_BODY;
const AXIS = "flex flex-col shrink-0";
const NO_AXIS = "ps-figures";
const NO_AXIS_MAIN = "ms-gap";
const AXIS_BAND = "relative flex-1";
const TICK =
	"absolute end-0 top-0 -translate-y-1/2 max-w-measure-short truncate";
const ZERO = "absolute end-0 bottom-0 translate-y-1/2";
const MAIN = "grow min-w-0";
const PLOT_MAIN = "flex flex-col";
const SCROLLS = "overflow-x-auto focus-ring-inside";
const WIDE = "w-max min-w-full";
const BAR_WIDE = "w-target shrink-0";
const PLOT = "relative";
const GRID = "absolute inset-x-0 top-0 flex flex-col";
const GRID_BAND = "flex-1";
const BARS = "relative flex";
const REGION = "flex flex-col justify-end items-center";
const BAR_FIT = "shrink-0 min-w-0 basis-[calc(100%/var(--regions))]";
const COLUMN = "relative h-full w-2/3";
const TIMES = "relative flex min-h-lh";
const TIME =
	"absolute top-0 flex min-w-0 w-[calc(100%/var(--regions))] whitespace-nowrap";
const TIME_FIRST = "start-0";
const TIME_LAST = "flex-row-reverse";
const TIME_TEXT = "mx-auto";
const TIME_SPACE_BOX =
	"absolute top-0 @container/time w-[calc(100%*var(--space)/var(--regions)/var(--time))]";
const TIME_MID =
	"absolute top-0 start-0 -translate-x-1/2 whitespace-nowrap hidden time-fits:block";
const CATEGORIES = "flex";
const CATEGORY =
	"flex shrink-0 min-w-0 basis-[calc(100%*var(--span)/var(--regions))]";
const CATEGORY_REGION =
	"flex justify-center min-w-0 w-[calc(100%/var(--span))]";
const CATEGORY_NAME = "whitespace-nowrap";
const META_FIGURES = cn(text({ role: "meta" }), FIGURES);

const READOUT = "sr-only";

const percent = (share: number) => `${share * 100}%`;
const sum = (values: readonly number[]) =>
	values.reduce((total, one) => total + one, 0);
const partValues = (bar: Bar, keys: readonly string[]) =>
	keys.map((key) => partOf(bar, key));

function usePlotWidth(
	ref: { readonly current: HTMLElement | null },
	on: boolean,
): { width: number | undefined; meta: number | undefined } {
	const [measured, setMeasured] = useState<{
		width: number | undefined;
		meta: number | undefined;
	}>({ width: undefined, meta: undefined });
	useLayoutEffect(() => {
		const node = ref.current;
		if (!on || !node) return;
		const measure = () => {
			const meta = textSize("meta", node);
			setMeasured({
				width: node.clientWidth,
				meta: Number.isFinite(meta) ? meta : undefined,
			});
		};
		measure();
		const resize = new ResizeObserver(measure);
		resize.observe(node);
		return () => resize.disconnect();
	}, [ref, on]);
	return measured;
}

const PAINTED_TIMES = "flex";
const PAINTED_TIME_END = "ms-auto";

interface Figures {
	figure: Intl.NumberFormat;
	tick: Intl.NumberFormat;
}

function formatters(
	top: number,
	step: number,
	unit: ChartUnit | undefined,
): Figures {
	const compact = top >= 10_000;
	const currency = currencyOf(unit);
	if (currency === undefined) {
		const plain = formatterFor(
			"number",
			undefined,
			compact
				? { notation: "compact", maximumFractionDigits: 1 }
				: { maximumFractionDigits: 1 },
		);
		return { figure: plain, tick: plain };
	}
	const money = { style: "currency", currency } as const;
	let rounding: Intl.NumberFormatOptions = {};
	if (compact)
		rounding = {
			notation: "compact",
			minimumFractionDigits: 0,
			maximumFractionDigits: 1,
		};
	else if (Number.isInteger(step))
		rounding = { minimumFractionDigits: 0, maximumFractionDigits: 0 };
	return {
		figure: formatterFor("number", undefined, money),
		tick: formatterFor("number", undefined, { ...money, ...rounding }),
	};
}

/** One function per bar region, each called with a loaded item. */
export interface BarRegions<T> {
	/** The item's React key, unique in the chart. */
	key: (item: T) => string;
	/** The bar's total, or `null` where the item has no reading (the sensor was down, the day was not counted): its region draws an empty dashed frame and reads "no reading", never 0, and the head's total and spans leave it out. */
	value: (item: T) => number | null;
	/** The bar's parts' values by the chart's `keys`; a key it lacks is 0. */
	parts?: (item: T) => Readonly<Record<string, number>> | undefined;
	/** The time drawn under its own bar (a word; never wraps or cuts): the first bar's and the last's always, and those between at evenly spaced strides (every 12th, 6th, 2nd bar, then each) as the plot's width holds them, so give every bar its time. */
	at?: (item: T) => string | undefined;
	/** The category under this bar, for an axis of buckets (hours, plans, countries) where `at` names times: every bar is named when the names fit under their bars, and every second, third… one when they would touch. */
	label?: (item: T) => string | undefined;
	/** The bar's period is not over (this month so far): it is drawn hatched, so a short last bar does not read as a fall. A flow's bar; a level's reading is drawn as any other. */
	partial?: (item: T) => boolean;
	/** The bar of the record open beside the chart (the month whose report stands in the next Pane): its region carries the selection wash, as a selected row does. */
	selected?: (item: T) => boolean;
}

/** Columns over time: one bar per item, stacked by one dimension when `keys` names its parts. */
export type BarChartProps<T = unknown> = Closed & {
	/** The items the bars draw, oldest first: constants, or a selection, which paints the chart until its read lands. */
	items: Datum<readonly T[]>;
	/** What the chart counts, which names the plot (a short phrase; read aloud, never drawn). */
	label: string;
	/** The names a bar's parts stack by, bottom first (each a word; the legend wraps between names): present, the chart is stacked and draws them as its legend in every form, each name holding its series mark. */
	keys?: readonly string[];
	/** The bar regions, read from each item. */
	bar: BarRegions<T>;
	/** What the values count (`requests`, `minutes`), drawn after the total; a unit that takes a plural is `{ one, other }` (`{ one: "flag", other: "flags" }`), the form chosen by the figure it follows; money is `{ currency: "USD" }`, its figures written in the currency with no word after them. */
	unit?: ChartUnit;
	/** The bars are a level, not a flow (a reading each hour, open flags per round, not requests per day): the head draws their span, the lowest bar to the highest ("18.2–21°C", "1–3 flags"), and each key its part's span, never their sum and never the last bar, which is the thing's own reading its record says. */
	level?: boolean;
};

const NONE: readonly never[] = [];

const PAINTED_SPAN: ChartSpan = { low: 0, high: 0 };

const BarRegion = memo(function BarRegion(props: {
	bar: Bar;
	keys: readonly string[] | undefined;
	top: number;
	floor: number;
	level: boolean;
	wide: boolean;
}) {
	const { bar, keys, top, floor, level } = props;
	const fill = (value: number, under: number, gap: number): VarStyle => ({
		"--fill": value / top,
		"--stack": `calc(${percent(under / top)} + ${gap} * var(--spacing-hairline))`,
	});
	const { value } = bar;
	const values = keys ? partValues(bar, keys) : [];
	const gaps = lifts(values);
	const travel = (value: number): VarStyle => ({
		"--travel": percent(1 - chartShare(value, { floor, top })),
	});
	let columns: ReactNode;
	if (value === null)
		columns = <div data-missing="" className={CHART_MISSING} />;
	else if (level)
		columns = (keys ?? [undefined]).map((key, at) => (
			<div
				key={key ?? ""}
				className={CHART_LEVEL}
				style={travel(key === undefined ? value : (values[at] ?? 0))}
			>
				<div
					className={cn(
						chartFill({
							series: key === undefined ? CHART_SERIES[0] : mark(at),
						}),
						CHART_DOT,
					)}
				/>
			</div>
		));
	else if (keys)
		columns = keys.map((key, at) => (
			<div
				key={key}
				className={cn(chartFill({ series: mark(at) }), CHART_BAR)}
				style={fill(values[at] ?? 0, sum(values.slice(0, at)), gaps[at] ?? 0)}
			/>
		));
	else
		columns = (
			<div
				className={cn(chartFill({ series: CHART_SERIES[0] }), CHART_BAR)}
				style={fill(value, 0, 0)}
			/>
		);
	return (
		<div
			data-selected={bar.selected ? "" : undefined}
			className={cn(
				CHART_GRID,
				REGION,
				props.wide ? BAR_WIDE : BAR_FIT,
				bar.selected && CHART_SELECTED,
			)}
		>
			<div
				className={cn(
					COLUMN,
					bar.partial && !level && value !== null && CHART_PARTIAL,
				)}
			>
				{columns}
			</div>
		</div>
	);
});

/** The total (the bars' span with `level`, none where that span is one reading) at body 500 with its unit, the parts' keys under it, then the axis beside the plot, its four gridlines a hairline each with its tick centred on it and the baseline with its 0, the columns in the chip marks by part, each bar in its region of the plot (at least `CHART_REGIONS`, seven: a shorter series, a day's first hours, stands in the first of them, the rest of the plot its gridlines); with `level`, each reading a dot in its mark against an axis around the readings (`levelScale`: its floor a step under the lowest, its top over the highest), the baseline's tick that floor. */
export function BarChart<T>(props: BarChartProps<T>) {
	const { label, keys, unit, level } = props;
	const words = useWords();
	const { drawn, frame } = useCollection(props.items);
	const { painted } = drawn;
	const { bar } = props;
	const items = painted ? NONE : drawn.value;
	const series = useMemo<Bar[]>(
		() =>
			items.map((item) => ({
				key: bar.key(item),
				value: bar.value(item),
				parts: bar.parts?.(item),
				partial: bar.partial?.(item) === true,
				selected: bar.selected?.(item) === true,
			})),
		[items, bar],
	);
	const times = useMemo(
		() =>
			items.map((item, index) => ({
				index,
				time: bar.at?.(item),
				space: timeSpace(index, items.length),
			})),
		[items, bar],
	);
	const first = times[0];
	const last = times.length > 1 ? times[times.length - 1] : undefined;
	const start = first?.time;
	const end = last?.time;
	const between = times.filter(
		(time) => time.space !== undefined && time.time !== undefined,
	);
	const longest = Math.max(1, ...times.map((time) => time.time?.length ?? 0));
	const categories =
		bar.label !== undefined && items.length < VIRTUAL_FROM
			? items.map((item) => bar.label?.(item) ?? "")
			: NONE;
	const labels = keys ?? [];
	const peaks = series.map((bar) =>
		keys && bar.value !== null ? sum(partValues(bar, keys)) : bar.value,
	);
	const peak = Math.max(0, ...readingsOf(peaks));
	const leveled = level ?? levelUnit(unit);
	const scale = leveled
		? levelScale(
				keys
					? series.flatMap((bar) =>
							bar.value === null ? [] : partValues(bar, keys),
						)
					: series.map((bar) => bar.value),
			)
		: chartScale(
				peaks,
				series.flatMap((bar) => [bar.value, ...partValues(bar, labels)]),
			);
	const { step, top, bands, floor } = scale;
	const { figure, tick } = formatters(top, step, unit);
	const head = chartHead(series, labels, leveled);
	const total = painted ? PAINTED_SPAN : head.total;
	const said = (span: ChartSpan | null): span is ChartSpan =>
		span !== null && (painted || !leveled || !spanFlat(span, figure.format));
	const edge = (kind: "axis" | "grid", index: number) =>
		chartBand({ kind, rule: band(index, bands) });
	const barAt = (index: number) => series[index] as Bar;
	const regionCount = chartRegions(series.length);
	const regions: VarStyle = { "--regions": regionCount };
	const spanned = (span: number): VarStyle => ({ "--span": span });
	const timed: VarStyle = { "--time": TIME_SPACE * longest };
	const spaceAt = (index: number, space: number | undefined): VarStyle => ({
		"--space": space,
		insetInlineStart: percent((index + 0.5) / regionCount),
	});
	const word = unit && total ? spanUnit(unit, total) : undefined;
	const reading = (value: number | null) => {
		if (value === null) return words.noReading;
		const span = { low: value, high: value };
		const named = unit ? spanUnit(unit, span) : undefined;
		const figured = spanText(span, figure.format) + (unitSymbol(unit) ?? "");
		return named ? `${figured} ${named}` : figured;
	};
	const keyTotals = labels.map((label, at) => ({
		label,
		value: painted ? PAINTED_SPAN : (head.parts[at] ?? null),
	}));
	const totalLine = !said(total) ? null : (
		<div className={cn(CHART_TOTAL, TOTAL)}>
			<span
				className={cn(
					text({ role: "body" }),
					textStrong({ role: "body" }),
					FIGURES,
				)}
			>
				<Decoded
					role="figure"
					painted={painted}
					text={spanText(total, figure.format) + (unitSymbol(unit) ?? "")}
					of={total.high}
				/>
			</span>
			{word ? <span className={text({ role: "meta" })}>{word}</span> : null}
		</div>
	);
	const windowed = series.length >= VIRTUAL_FROM;
	const ticks = !painted && (leveled ? total !== null : peak > 0);
	const scroll = useScroller();
	const chosenAt = series.findIndex((one) => one.selected);
	useChosenKept(
		windowed ? scroll.node : null,
		chosenAt < 0 ? undefined : series[chosenAt]?.key,
	);
	const bars = useRef<HTMLDivElement>(null);
	const plot = useRef<HTMLDivElement>(null);
	const measured = usePlotWidth(plot, categories.length > 0);
	const stride = axisStride(
		regionCount,
		measured.width,
		Math.max(0, ...categories.map((name) => name.length)),
		measured.meta,
	);
	let under: ReactNode = null;
	if (!painted && categories.length > 0)
		under = (
			<div aria-hidden className={CATEGORIES}>
				{categoryGroups(categories.length, stride).map(({ from, span }) => {
					const name = categories[from];
					return (
						<span
							key={series[from]?.key}
							style={spanned(span)}
							className={cn(META_FIGURES, CATEGORY)}
						>
							{name ? (
								<span className={CATEGORY_REGION}>
									<span className={CATEGORY_NAME}>{name}</span>
								</span>
							) : null}
						</span>
					);
				})}
			</div>
		);
	else if (painted)
		under = (
			<div aria-hidden className={PAINTED_TIMES}>
				{[0, 1].map((at) => (
					<span
						key={at}
						className={cn(META_FIGURES, at === 1 && PAINTED_TIME_END)}
					>
						<Painted role="word" at={at} />
					</span>
				))}
			</div>
		);
	else if (start || end || between.length > 0)
		under = (
			<div aria-hidden style={timed} className={TIMES}>
				{start ? (
					<span className={cn(META_FIGURES, TIME, TIME_FIRST)}>
						<span className={TIME_TEXT}>{start}</span>
					</span>
				) : null}
				{end ? (
					<span
						style={{
							insetInlineStart: percent((series.length - 1) / regionCount),
						}}
						className={cn(META_FIGURES, TIME, TIME_LAST)}
					>
						<span className={TIME_TEXT}>{end}</span>
					</span>
				) : null}
				{between.map(({ index, time, space }) => (
					<span
						key={index}
						style={spaceAt(index, space)}
						className={cn(META_FIGURES, TIME_SPACE_BOX)}
					>
						<span className={TIME_MID}>{time}</span>
					</span>
				))}
			</div>
		);
	return (
		<FrameBody frame={frame}>
			<FrameLine frame={frame} />
			<div
				data-wide=""
				inert={painted || undefined}
				data-still={stillOf(frame)}
				className={cn(CHART, STACK)}
			>
				{labels.length > 0 ? (
					<div className={cn(CHART_HEAD, HEAD)}>
						{totalLine}
						<div className={cn(CHART_KEYS, KEYS)}>
							{keyTotals.map((key, at) => (
								<Key key={key.label} name={key.label} at={at}>
									{said(key.value) ? (
										<span className={META_FIGURES}>
											<Decoded
												role="figure"
												at={at}
												painted={painted}
												text={spanText(key.value, figure.format)}
												of={key.value.high}
											/>
										</span>
									) : null}
								</Key>
							))}
						</div>
					</div>
				) : (
					totalLine
				)}
				<div
					className={cn(
						CHART_BODY,
						BODY,
						lineBox({ role: "meta" }),
						!ticks && NO_AXIS,
					)}
				>
					{ticks ? (
						<div aria-hidden className={cn(CHART_GRID, CHART_TICK_LANE, AXIS)}>
							{Array.from({ length: bands }, (_, index) => (
								<div key={index} className={cn(edge("axis", index), AXIS_BAND)}>
									<span className={cn(META_FIGURES, TICK)}>
										<Swap id={tick.format(top - step * index)}>
											{tick.format(top - step * index)}
										</Swap>
									</span>
									{index === bands - 1 ? (
										<span className={cn(META_FIGURES, ZERO)}>
											{tick.format(floor)}
										</span>
									) : null}
								</div>
							))}
						</div>
					) : null}
					<div
						ref={scroll.ref}
						{...(windowed
							? { role: "group", "aria-label": label, tabIndex: 0 }
							: {})}
						className={cn(MAIN, windowed && SCROLLS, !ticks && NO_AXIS_MAIN)}
					>
						<Scroller value={scroll}>
							<div
								ref={plot}
								style={regions}
								className={cn(CHART_MAIN, PLOT_MAIN, windowed && WIDE)}
							>
								{painted ? (
									<div className={cn(CHART_GRID, PAINT_BOX)} />
								) : (
									<div aria-hidden className={PLOT}>
										<div className={cn(CHART_GRID, GRID)}>
											{Array.from({ length: bands }, (_, index) => (
												<div
													key={index}
													className={cn(edge("grid", index), GRID_BAND)}
												/>
											))}
										</div>
										<div ref={bars} className={BARS}>
											<Window
												horizontal
												count={series.length}
												keyOf={(index) => barAt(index).key}
												row={(index) => (
													<BarRegion
														key={barAt(index).key}
														bar={barAt(index)}
														keys={keys}
														top={top}
														floor={floor}
														level={leveled}
														wide={windowed}
													/>
												)}
												box={bars}
												keep={chosenAt < 0 ? undefined : chosenAt}
											/>
										</div>
									</div>
								)}
								{under}
							</div>
						</Scroller>
						{painted ? null : (
							<table className={READOUT}>
								<caption>{label}</caption>
								<tbody>
									{items.map((item, index) => {
										const one = barAt(index);
										const named =
											bar.label?.(item) ?? bar.at?.(item) ?? String(index + 1);
										return (
											<tr
												key={one.key}
												aria-current={one.selected || undefined}
											>
												<th scope="row">{named}</th>
												<td>
													{reading(one.value)}
													{one.partial && !leveled ? `, ${words.soFar}` : ""}
												</td>
												{labels.map((key, at) => (
													<td key={key}>
														{`${key}: ${reading(one.value === null ? null : (partValues(one, labels)[at] ?? 0))}`}
													</td>
												))}
											</tr>
										);
									})}
								</tbody>
							</table>
						)}
					</div>
				</div>
			</div>
		</FrameBody>
	);
}

function Key(props: { name: string; at: number; children: ReactNode }) {
	return (
		<span className={cn(CHART_KEY, KEY)}>
			<span
				className={cn(
					CHART_KEY_DOT,
					chartFill({ series: mark(props.at) }),
					DOT,
				)}
			/>
			<span className={text({ role: "meta" })}>{props.name}</span>
			{props.children}
		</span>
	);
}
