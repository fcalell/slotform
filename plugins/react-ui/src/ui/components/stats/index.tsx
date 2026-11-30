import { cn } from "@slotform/ui-core/cn";
import type { StatSpec } from "@slotform/ui-core/descriptors";
import { useRow, useSelections } from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import { type Datum, isEnded, paints, shownText } from "@slotform/ui-core/read";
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
import { EndedLine, FailedRetry, RetryButton } from "../../lib/read.tsx";
import { Decoded } from "../../lib/region.tsx";
import { CountLinks, Said } from "./count-links.tsx";
import { Meter } from "./meter.tsx";
import { FIGURE, FIGURE_DIGITS, LABEL, NUMBER } from "./parts.ts";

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
				/** The figure: a constant or a selection, which paints until its read lands. */
				value: Datum<number>;
				/** A sentence under the figure: a constant or a selection. */
				line?: Datum<string>;
			} & (S extends { bound: number }
					? {
							/** What the figure counts: a constant or a selection. */
							label: Datum<string>;
							/** The limit the value is a share of: a constant or a selection. */
							bound: Datum<number>;
						}
					: {
							/** What the figure counts: a short phrase that wraps. */
							label: string;
							/** Not with a plain count. */
							bound?: never;
						})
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
					text={figure.painted ? undefined : NUMBER.format(figure.value)}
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
				<RetryButton
					busy={busy}
					retry={retry}
					aria-label={`${words.retry} ${item.label}`}
					className={cn(STATS_FIGURE, RETRY)}
				>
					<FailedRetry held={held} busy={busy} />
				</RetryButton>
			) : (
				<p className={cn(STATS_FIGURE, FIGURE)}>
					{digits}
					{unit}
				</p>
			)}
			{held ? (
				<EndedLine held={held} />
			) : (
				<>
					<Said line={line} at={at} />
					{item.counts ? <CountLinks counts={item.counts} /> : null}
				</>
			)}
		</li>
	);
}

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
