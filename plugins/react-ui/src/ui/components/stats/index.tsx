import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "@slotform/ui-core/cn";
import type { StatSpec } from "@slotform/ui-core/descriptors";
import { formatterFor } from "@slotform/ui-core/format";
import { useRow, useSelections } from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import {
	type Datum,
	endedSentence,
	isEnded,
	paints,
	shownText,
} from "@slotform/ui-core/read";
import { PRESS_WASH, text } from "@slotform/ui-core/roster/shared";
import {
	STATS,
	STATS_CELL,
	STATS_EDGE,
	STATS_FIGURE,
	STATS_OPENS,
} from "@slotform/ui-core/roster/stats";
import { lineBox } from "@slotform/ui-core/roster/text";
import { Icon } from "../../atoms/icon/index.tsx";
import type { Closed } from "../../lib/closed.ts";
import { follow } from "../../lib/navigate.ts";
import { Painted } from "../../lib/paint.tsx";
import { FailedMark, RetryMark } from "../../lib/read.tsx";
import { Decoded } from "../../lib/region.tsx";
import { CountLinks } from "./count-links.tsx";
import { Meter } from "./meter.tsx";
import { FIGURE, FIGURE_DIGITS, LABEL } from "./parts.ts";

const CLIP = "shrink-0 overflow-hidden";
const CELLS = "flex flex-wrap";
const EDGE = "pointer-events-none";
const CELL =
	"relative flex flex-col min-w-min grow basis-1/2 page-tablet:basis-0";
const LABEL_LINE = "flex items-start gap-gap";
const GLYPH = "flex items-center h-[1lh]";
const HIT = "absolute inset-0 focus-visible:-outline-offset-2";
const UNIT = "shrink-0 whitespace-nowrap";

/** A cell: a `StatSpec` whose figure and line are each a constant or a selection. */
export type StatsItem = StatSpec extends infer S
	? S extends StatSpec
		? Omit<S, "value" | "bound" | "label" | "line"> & {
				value: Datum<number>;
				line?: Datum<string>;
			} & (S extends { bound: number }
					? { label: Datum<string>; bound: Datum<number> }
					: { label: string; bound?: never })
		: never
	: never;

/** A strip of counts. */
export interface StatsProps extends Closed {
	/** The cells, in order: each a label over its figure, or a share of its `bound` drawn as a meter (its label a selection too). */
	items: readonly StatsItem[];
}

const RETRY = "flex min-w-0 items-center text-start min-h-target";

function Cell({
	item,
	at,
}: {
	item: Extract<StatsItem, { bound?: never }>;
	at: number;
}) {
	const words = useWords();
	const [figure, sentence] = useSelections([item.value, item.line]);
	const { ended: held, busy, retry } = useRow([item.value, item.line]);
	const painted = paints(figure);
	const line = shownText(sentence);
	const ended = figure.painted && isEnded(figure.phase);
	const opens = item.href !== undefined && !figure.painted;
	const unit = item.unit ? (
		<span className={cn(text({ role: "meta" }), UNIT)}>{item.unit}</span>
	) : null;
	const digits = (
		<span className={cn(text({ role: "figure" }), FIGURE_DIGITS)}>
			{ended ? (
				<span aria-hidden className="invisible">
					{"0"}
				</span>
			) : (
				<Decoded
					role="figure"
					at={at}
					painted={painted}
					text={figure.painted ? undefined : number.format(figure.value)}
					of={figure.painted ? undefined : figure.value}
				/>
			)}
		</span>
	);
	return (
		<li
			inert={painted || undefined}
			className={cn(STATS_CELL, CELL, opens && PRESS_WASH)}
		>
			{opens ? (
				// biome-ignore lint/a11y/useAnchorContent: the hit covers the cell, named by its label
				<a
					href={item.href}
					onClick={follow}
					aria-label={item.label}
					className={HIT}
				/>
			) : null}
			<span className={LABEL_LINE}>
				<span className={cn(text({ role: "meta" }), LABEL, "min-w-0 grow")}>
					{item.label}
				</span>
				{opens ? (
					<span
						aria-hidden
						className={cn(lineBox({ role: "meta" }), GLYPH, STATS_OPENS)}
					>
						<Icon name="ChevronRight" fit="meta" />
					</span>
				) : null}
			</span>
			{held ? (
				<BaseButton
					onClick={() => {
						if (!busy) void retry();
					}}
					aria-label={`${words.retry} ${item.label}`}
					className={cn(STATS_FIGURE, RETRY)}
				>
					<FailedMark />
					{held === "failed" ? <RetryMark busy={busy} /> : null}
				</BaseButton>
			) : (
				<p className={cn(STATS_FIGURE, FIGURE)}>
					{digits}
					{unit}
				</p>
			)}
			{held ? (
				<p className={text({ role: "meta" })}>{endedSentence(words, held)}</p>
			) : (
				<>
					{line ? (
						<p className={text({ role: "meta" })}>
							{line.painted ? <Painted role="phrase" at={at} /> : line.text}
						</p>
					) : null}
					{item.counts ? <CountLinks counts={item.counts} /> : null}
				</>
			)}
		</li>
	);
}

const number = formatterFor("number");

/** One hairline card of counts split by hairlines, each cell its label in meta over its figure in tabular figures (its unit muted beside it), then a `line` or sub-counts as links, or the whole cell a link to its list, a chevron at its label's end. */
export function Stats({ items }: StatsProps) {
	return (
		<div className={cn(STATS, CLIP)}>
			<ul className={CELLS}>
				{items.map((item, at) =>
					item.bound !== undefined ? (
						<li key={at} className={cn(STATS_CELL, CELL)}>
							<Meter
								label={item.label}
								value={item.value}
								max={item.bound}
								mark={item.mark}
								goal={item.goal}
								line={item.line}
								counts={item.counts}
								at={at}
							/>
						</li>
					) : (
						<Cell key={at} item={item} at={at} />
					),
				)}
			</ul>
			<div aria-hidden className={cn(STATS_EDGE, EDGE)} />
		</div>
	);
}
