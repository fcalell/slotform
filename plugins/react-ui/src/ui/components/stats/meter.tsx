import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "@slotform/ui-core/cn";
import type { CountLink, MeterMark } from "@slotform/ui-core/descriptors";
import { formatterFor } from "@slotform/ui-core/format";
import { levelOf } from "@slotform/ui-core/list-state";
import { type PaintRole, paintText } from "@slotform/ui-core/paint";
import { useRow, useSelections } from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import {
	type Datum,
	endedSentence,
	isEnded,
	shownText,
} from "@slotform/ui-core/read";
import { text } from "@slotform/ui-core/roster/shared";
import {
	METER,
	METER_MARK,
	METER_TRACK,
	meterFill,
	STATS_FIGURE,
	TRAVEL_X,
} from "@slotform/ui-core/roster/stats";
import type { Closed } from "../../lib/closed.ts";
import { PAINT_BOX, Painted } from "../../lib/paint.tsx";
import { FailedMark, RetryMark } from "../../lib/read.tsx";
import { Decoded } from "../../lib/region.tsx";
import type { VarStyle } from "../../lib/style.ts";
import { CountLinks } from "./count-links.tsx";
import { FIGURE, FIGURE_DIGITS, LABEL } from "./parts.ts";

const STACK = "flex flex-col min-w-0";
const ROOT = "relative";
const RETRY =
	"text-left after:absolute after:inset-0 focus-visible:outline-none in-data-[modality=keyboard]:focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring";
const FAILED = "flex min-w-0 items-center min-h-target";
const BAR = "relative @container";
const TRACK = "overflow-hidden";
const TICK = "absolute";
const TRAVEL = "absolute inset-y-0 left-0 w-0";

interface MeterBase extends Closed {
	label: Datum<string>;
	value: Datum<number>;
	max: Datum<number>;
	mark?: MeterMark;
	goal?: true;
}

interface MeterLine {
	line?: Datum<string>;
	counts?: readonly CountLink[];
}

type MeterProps = MeterBase & MeterLine;

function Blank({ role, at }: { role: PaintRole; at: number }) {
	return (
		<span aria-hidden className="invisible">
			{paintText(role, at)}
		</span>
	);
}

/** The meter form of a bound stat, a cell like the plain one: the label in meta (it wraps at its words), the share in percent as its figure under it, the bar under them filling by the share in the meta ink, amber once near full (at its `mark` when it has one) and `danger` once over, or, for a `goal` (tests passing of all of them), the meta ink short of it and the good tone once reached, never amber or `danger`; the line under the bar: the `line`, or the counts as links. */
export function Meter({
	label,
	value,
	max,
	line,
	counts,
	mark,
	goal,
	at,
}: MeterProps & { at: number }) {
	const words = useWords();
	const [l, v, m, n] = useSelections([label, value, max, line]);
	const { ended: held, busy, retry } = useRow([label, value, max, line]);
	const ended = [l, v, m].some((one) => one.painted && isEnded(one.phase));
	const absent = l.painted || v.painted || m.painted;
	const painted = absent && !ended;
	const used = absent ? 0 : (v.value as number);
	const limit = absent ? 0 : (m.value as number);
	const share = limit > 0 ? used / limit : 0;
	const markShare = mark && limit > 0 ? mark.value / limit : undefined;
	const fill: VarStyle = {
		"--fill": Math.min(share, 1),
	};
	const tick: VarStyle | undefined =
		markShare === undefined
			? undefined
			: { "--travel": `${Math.min(Math.max(markShare, 0), 1) * 100}cqw` };
	const percent = formatterFor("number", undefined, {
		style: "percent",
		maximumFractionDigits: 0,
	}).format(share);
	const reads = absent
		? painted
			? { "aria-hidden": true }
			: {}
		: {
				role: "meter",
				"aria-label": l.value as string,
				"aria-valuemin": 0,
				"aria-valuemax": limit,
				"aria-valuenow": Math.min(used, limit),
			};
	const said = shownText(n);
	const name = cn(text({ role: "meta" }), LABEL);
	const named = painted ? (
		<Painted role="name" at={at} />
	) : l.painted ? (
		<Blank role="name" at={at} />
	) : (
		l.value
	);
	const title =
		held === "failed" ? (
			<BaseButton
				onClick={() => {
					if (!busy) void retry();
				}}
				aria-label={`${words.retry} ${l.painted ? "" : l.value}`.trim()}
				className={cn(name, RETRY)}
			>
				{named}
			</BaseButton>
		) : (
			<span className={name}>{named}</span>
		);
	return (
		<div inert={painted || undefined} className={cn(METER, STACK, ROOT)}>
			<div {...reads} className={cn(METER, STACK)}>
				{title}
				<p className={cn(STATS_FIGURE, FIGURE)}>
					{held ? (
						<span className={FAILED}>
							<FailedMark />
							{held === "failed" ? <RetryMark busy={busy} /> : null}
						</span>
					) : (
						<span className={cn(text({ role: "figure" }), FIGURE_DIGITS)}>
							{absent && !painted ? (
								<Blank role="figure" at={at} />
							) : (
								<Decoded
									role="figure"
									at={at}
									painted={painted}
									text={percent}
									of={share}
								/>
							)}
						</span>
					)}
				</p>
				<div className={BAR}>
					<div className={cn(METER_TRACK, TRACK, painted && PAINT_BOX)}>
						{absent ? null : (
							<div
								className={meterFill({
									level: levelOf(share, markShare, goal === true),
								})}
								style={fill}
							/>
						)}
					</div>
					{markShare !== undefined ? (
						<div className={cn(TRAVEL_X, TRAVEL)} style={tick}>
							<div className={cn(METER_MARK, TICK)} />
						</div>
					) : null}
				</div>
			</div>
			{held ? (
				<p className={text({ role: "meta" })}>{endedSentence(words, held)}</p>
			) : counts ? (
				<CountLinks counts={counts} painted={painted} />
			) : null}
			{!held && said ? (
				<p className={text({ role: "meta" })}>
					{said.painted ? <Painted role="phrase" at={at} /> : said.text}
				</p>
			) : null}
		</div>
	);
}
