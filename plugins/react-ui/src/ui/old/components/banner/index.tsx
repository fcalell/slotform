import type { Offered } from "@slotform/ui-core/acts";
import { GLYPHS } from "@slotform/ui-core/banner";
import { timeLeft } from "@slotform/ui-core/clock";
import { cn } from "@slotform/ui-core/cn";
import type { LinkAct, Run, Runs } from "@slotform/ui-core/descriptors";
import { useOffer } from "@slotform/ui-core/react/acts";
import { usePending } from "@slotform/ui-core/react/clock";
import { useSelections } from "@slotform/ui-core/react/read";
import { ReasonHostContext } from "@slotform/ui-core/react/reason";
import type { Datum } from "@slotform/ui-core/read";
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
import type { Act } from "../../../lib/act.ts";
import type { Closed } from "../../../lib/closed.ts";
import { RunText } from "../../../lib/code.tsx";
import { useReasonLine } from "../../atoms/button/reason.tsx";
import { Icon, IconBase } from "../../atoms/icon/index.tsx";
import { Spinner } from "../../atoms/spinner/index.tsx";
import { ActFace } from "../button/face.tsx";
import { Fill } from "./pending.tsx";

const BOX = "@container/banner flex flex-col justify-center";
const PENDING = "relative overflow-hidden";
const MAIN = "relative flex flex-wrap items-center";
const MAIN_RUN =
	"items-start @max-list/banner:flex-col @max-list/banner:items-stretch";
const YIELDS = `grow ${YIELDS_FIRST} basis-0 min-w-2/3`;
const LINE = `items-start flex ${YIELDS}`;
const CONTROL_AIR =
	"py-[calc((var(--spacing-control)-1lh)/2)] @max-list/banner:py-0";
const GLYPH_BOX = "flex shrink-0 items-center h-lh";
const TIME = "shrink-0";
const SENTENCE = "min-w-0 grow";
const FLOW =
	"flex flex-wrap items-center gap-x-gap grow min-w-0 @max-list/banner:flex-col @max-list/banner:items-start @max-list/banner:gap-y-gap";
const FLOW_SENTENCE = `${YIELDS} @max-list/banner:grow-0 @max-list/banner:shrink @max-list/banner:basis-auto @max-list/banner:min-w-0`;
const FLOW_ACTED = "items-start";
const GLYPH_ACTED = "h-control @max-list/banner:h-lh";
const END = "flex items-center gap-gap min-w-0 max-w-full";
const ACT_REGION = "flex min-w-0 max-w-full";

function Glyph(props: { painted: boolean; tone: Tone }) {
	if (props.painted) return <IconBase name="Info" stroke="line" painted />;
	if (props.tone === "running") return <Spinner />;
	return <Icon name={GLYPHS[props.tone]} />;
}

/** A sentence about the state of the page, the app or a Section, in the flow. */
export interface BannerProps extends Closed {
	/** What it tells: news (`active`, the default), a caution (`attention`), or a failure (`failed`, announced at once); a selection paints the glyph until its read lands. */
	tone?: Datum<Tone | undefined>;
	/** The text beside the glyph (a sentence; wraps): words, or runs, whose `{ code }` stands boxed in the mono and wraps whole inside its box (a refused path). */
	sentence: Datum<Run | Runs | undefined>;
	/** The one act it offers, at the line's end (a `{ label, href }` is a link to a route, an anchor); a blocked act's reason draws on the banner's own line, under it. */
	act?: Offered<Act | LinkAct | undefined>;
	/** When the run the banner tells of ends (use with `tone="running"`): the banner draws the time left after the sentence, before the act as one end (on the sentence's first line, under the sentence where the banner is narrow), and a line along its foot that fills toward it at a constant pace, and the clock stops at 0:00. */
	until?: Date;
}

/** A block in the flow: it fades in on `base` as it mounts. */
export function Banner({ tone, sentence, act, until }: BannerProps) {
	const [picked, said] = useSelections([tone, sentence]);
	const offer = useOffer<Act | LinkAct>(act);
	const drawn = (picked.painted ? undefined : picked.value) ?? "active";
	const { end, attempt, now } = usePending(until);
	const waits = picked.painted || offer.waits;
	const reason = useReasonLine(offer.blocked, "banner");
	const running = end !== undefined && offer.drawn;
	if (said.painted || said.value === undefined) return null;
	const beside = !running && end === undefined && offer.drawn;
	const line = (
		<p
			className={cn(
				text({ role: "body" }),
				running ? SENTENCE : FLOW_SENTENCE,
				beside && CONTROL_AIR,
			)}
		>
			{typeof said.value === "string" ? (
				said.value
			) : (
				<RunText runs={partRuns(said.value)} whole />
			)}
		</p>
	);
	const actNode = offer.drawn ? (
		<ReasonHostContext value={reason.host}>
			<ActFace act={offer.given} kind="secondary" />
		</ReasonHostContext>
	) : null;
	const ending =
		end === undefined && !offer.drawn ? null : (
			<div className={END}>
				{end === undefined ? null : (
					<span aria-hidden className={cn(TIME, PENDING_LEFT)}>
						{timeLeft(end, now)}
					</span>
				)}
				{actNode ? <span className={ACT_REGION}>{actNode}</span> : null}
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
				<div className={cn(BANNER_ROW, LINE, running && CONTROL_AIR)}>
					<span
						className={cn(
							GLYPH_BOX,
							bannerGlyph({ tone: drawn }),
							beside && GLYPH_ACTED,
						)}
					>
						<Glyph painted={picked.painted} tone={drawn} />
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
