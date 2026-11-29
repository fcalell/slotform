import { type Offered, offered } from "@slotform/ui-core/acts";
import { GLYPHS } from "@slotform/ui-core/banner";
import { timeLeft } from "@slotform/ui-core/clock";
import { cn } from "@slotform/ui-core/cn";
import type { LinkAct, Run, Runs } from "@slotform/ui-core/descriptors";
import { usePending } from "@slotform/ui-core/react/clock";
import { useDrawsFailure, useSelections } from "@slotform/ui-core/react/read";
import { ReasonHostContext } from "@slotform/ui-core/react/reason";
import { useWords } from "@slotform/ui-core/react/words";
import { type Datum, endedReason } from "@slotform/ui-core/read";
import {
	BANNER_MAIN,
	BANNER_ROW,
	banner,
	bannerGlyph,
	PENDING_LEFT,
} from "@slotform/ui-core/roster/banner";
import { BLOCK_IN, text, YIELDS_FIRST } from "@slotform/ui-core/roster/shared";
import { partRuns } from "@slotform/ui-core/runs";
import type { Tone } from "@slotform/ui-core/tokens";
import { useReasonLine } from "../../atoms/button/reason.tsx";
import { Icon, IconBase } from "../../atoms/icon/index.tsx";
import { Spinner } from "../../atoms/spinner/index.tsx";
import type { Act } from "../../lib/act.ts";
import type { Closed } from "../../lib/closed.ts";
import { RunText } from "../../lib/code.tsx";
import { ButtonBase } from "../button/base.tsx";
import { ActFace } from "../button/face.tsx";
import { Fill } from "./pending.tsx";

const BOX = "flex flex-col justify-center";
const PENDING = "relative overflow-hidden";
const MAIN = "relative flex flex-wrap items-center";
const MAIN_RUN = "items-start touch:flex-col touch:items-stretch";
const LINE = `items-start flex grow ${YIELDS_FIRST} basis-0 min-w-2/3`;
const LINE_RUN = "py-[calc((var(--spacing-control)-1lh)/2)] touch:py-0";
const GLYPH_BOX = "flex shrink-0 items-center h-lh";
const TIME = "shrink-0";
const SENTENCE = "min-w-0 grow";
const FLOW =
	"flex flex-wrap items-center gap-x-gap grow min-w-0 touch:flex-col touch:items-start touch:gap-y-gap";
const FLOW_SENTENCE = `grow ${YIELDS_FIRST} basis-0 min-w-2/3 touch:grow-0 touch:shrink touch:basis-auto touch:min-w-0`;
const FLOW_ACTED = "items-start";
const FLOW_SENTENCE_ACTED =
	"py-[calc((var(--spacing-control)-1lh)/2)] touch:py-0";
const GLYPH_ACTED = "h-control touch:h-lh";
const END = "flex items-center gap-gap min-w-0 max-w-full";
const ACT_REGION = "flex min-w-0 max-w-full";

/** A sentence about the state of the page, the app or a Section, in the flow. */
export interface BannerProps extends Closed {
	/** What it tells: news (`active`, the default), a caution (`attention`), or a failure (`failed`, announced at once). A selection paints the glyph, in the news tint, until its read lands. */
	tone?: Datum<Tone | undefined>;
	/** The text beside the glyph (a sentence; wraps): words, or runs, whose `{ code }` stands boxed in the mono and wraps whole inside its box (a refused path). */
	sentence: Datum<Run | Runs | undefined>;
	/** The one act it offers, at the line's end (a `{ label, href }` is a link to a route, an anchor); a blocked act's reason draws on the banner's own line, under it. */
	act?: Offered<Act | LinkAct | undefined>;
	/** When the run the banner tells of ends (use with `tone="running"`): the banner draws the time left after the sentence, before the act as one end (on the sentence's first line, under the sentence on touch), and a line along its foot that fills toward it at a constant pace, and the clock stops at 0:00. */
	until?: Date;
}

/** A block in the flow: it fades in on `base` as it mounts. */
export function Banner({ tone, sentence, act, until }: BannerProps) {
	const lifted = offered<Act | LinkAct | undefined>(act);
	const [picked, said, offer] = useSelections([tone, sentence, lifted]);
	useDrawsFailure([lifted]);
	const drawn = (picked.painted ? undefined : picked.value) ?? "active";
	const { end, attempt, now } = usePending(until);
	const words = useWords();
	const ended = offer.painted ? endedReason(words, offer.phase) : undefined;
	const waits = picked.painted || (offer.painted && ended === undefined);
	const given = offer.painted ? undefined : offer.value;
	const blocked =
		ended ?? (given && "blocked" in given ? given.blocked : undefined);
	const reason = useReasonLine(blocked, "desktop");
	const running = end !== undefined && (offer.painted || given !== undefined);
	if (said.painted || said.value === undefined) return null;
	const beside = !running && end === undefined && (offer.painted || given);
	const line = (
		<p
			className={cn(
				text({ role: "body" }),
				running ? SENTENCE : FLOW_SENTENCE,
				beside && FLOW_SENTENCE_ACTED,
			)}
		>
			{typeof said.value === "string" ? (
				said.value
			) : (
				<RunText runs={partRuns(said.value)} whole />
			)}
		</p>
	);
	const ending =
		end === undefined && !offer.painted && !given ? null : (
			<div className={END}>
				{end === undefined ? null : (
					<span aria-hidden className={cn(TIME, PENDING_LEFT)}>
						{timeLeft(end, now)}
					</span>
				)}
				{offer.painted ? (
					<span className={ACT_REGION}>
						{ended === undefined ? (
							<ButtonBase act="secondary" label="" painted />
						) : (
							<ReasonHostContext value={reason.host}>
								<ButtonBase act="secondary" label={ended} blocked={ended} />
							</ReasonHostContext>
						)}
					</span>
				) : given ? (
					<span className={ACT_REGION}>
						<ReasonHostContext value={reason.host}>
							<ActFace act={given} kind="secondary" blocked={blocked} />
						</ReasonHostContext>
					</span>
				) : null}
			</div>
		);
	return (
		<div
			role={drawn === "failed" ? "alert" : "status"}
			inert={waits || undefined}
			className={cn(
				banner({ tone: drawn }),
				BOX,
				BLOCK_IN,
				end !== undefined && PENDING,
			)}
		>
			{attempt === undefined ? null : (
				<Fill
					key={`${attempt.start}-${attempt.end}`}
					attempt={attempt}
					now={now}
				/>
			)}
			<div className={cn(BANNER_MAIN, MAIN, running && MAIN_RUN)}>
				<div className={cn(BANNER_ROW, LINE, running && LINE_RUN)}>
					<span
						className={cn(
							GLYPH_BOX,
							bannerGlyph({ tone: drawn }),
							beside && GLYPH_ACTED,
						)}
					>
						{picked.painted ? (
							<IconBase name="Info" stroke="line" painted />
						) : drawn === "running" ? (
							<Spinner />
						) : (
							<Icon name={GLYPHS[drawn]} />
						)}
					</span>
					{running ? (
						line
					) : (
						<div className={cn(FLOW, beside && FLOW_ACTED)}>
							{line} {ending}
						</div>
					)}
				</div>
				{running ? ending : null}
			</div>
			{reason.line}
		</div>
	);
}
