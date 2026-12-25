import type { Offered } from "@slotform/ui-core/acts";
import {
	type PendingAttempt,
	pendingShare,
	timeLeft,
} from "@slotform/ui-core/clock";
import { cn } from "@slotform/ui-core/cn";
import type { LinkAct } from "@slotform/ui-core/descriptors";
import { useOffer } from "@slotform/ui-core/react/acts";
import { usePending } from "@slotform/ui-core/react/clock";
import { ReasonHostContext } from "@slotform/ui-core/react/reason";
import {
	PENDING_BAR,
	PENDING_FILL,
	PENDING_LEFT,
	PENDING_ROW,
	PENDING_TRACK,
} from "@slotform/ui-core/roster/banner";
import { text, YIELDS_FIRST } from "@slotform/ui-core/roster/shared";
import { useState } from "react";
import type { Act } from "../../../lib/act.ts";
import type { Closed } from "../../../lib/closed.ts";
import { useReducedMotion } from "../../../lib/media.ts";
import type { VarStyle } from "../../../lib/style.ts";
import { useReasonLine } from "../../atoms/button/reason.tsx";
import { Spinner } from "../../atoms/spinner/index.tsx";
import { ActFace } from "../button/face.tsx";

const BAR = "@container/banner flex flex-col";
const ROW =
	"flex items-center @max-list/banner:flex-col @max-list/banner:items-stretch";
const TRACK = `relative flex items-center grow ${YIELDS_FIRST} min-w-0 overflow-hidden`;
const FILL = "absolute bottom-0 inset-x-0 motion-safe:animate-pending-fill";
const SPINNER_REGION = "relative flex shrink-0 text-ink-meta";
const SENTENCE =
	"relative min-w-0 grow py-[calc((var(--spacing-control)-1lh)/2)]";
const LEFT = "relative shrink-0";

export function Fill(props: { attempt: PendingAttempt; now: number }) {
	const { attempt } = props;
	const [at] = useState(Date.now);
	const reduced = useReducedMotion();
	const fill: VarStyle = {
		"--fill": reduced ? pendingShare(attempt, props.now) : 1,
		"--from": pendingShare(attempt, at),
		"--ms": Math.max(0, attempt.end - at),
	};
	return <span aria-hidden className={cn(PENDING_FILL, FILL)} style={fill} />;
}

/** Work the page waits on, in an ActionBar's place: the `pending` an `ActionBar` takes, at the bar's own height. Outside the package's exports; a place that held no bar draws a `Banner` with `until`. */
export interface PendingBarProps extends Closed {
	/** What is happening, announced as it changes (a short phrase; wraps in a narrow column). */
	sentence: string;
	/** When the work ends: the track fills toward it and shows the time left; unset, a spinner turns. */
	until?: Date;
	/** The one act, a hairline Button beside the track (a `{ label, href }` is a link to a route, an anchor); a blocked act's reason draws under the bar. */
	act?: Offered<Act | LinkAct>;
}

/** One line on the group ground: the spinner, or a meta-ink line along the track's foot filling toward `until` with the time left beside the sentence, which alone is the live region; the act beside it, under it where the bar is narrower than a list. */
export function PendingBar({ sentence, until, act }: PendingBarProps) {
	const { end, attempt, now } = usePending(until);
	const { drawn, given, blocked } = useOffer<Act | LinkAct>(act);
	const { host, line } = useReasonLine(blocked, "banner");
	return (
		<div className={cn(PENDING_BAR, BAR)}>
			<div className={cn(PENDING_ROW, ROW)}>
				<div className={cn(PENDING_TRACK, TRACK)}>
					{end === undefined || attempt === undefined ? (
						<span className={SPINNER_REGION}>
							<Spinner />
						</span>
					) : (
						<Fill
							key={`${attempt.start}-${attempt.end}`}
							attempt={attempt}
							now={now}
						/>
					)}
					<span role="status" className={cn(text({ role: "body" }), SENTENCE)}>
						{sentence}
					</span>
					{end === undefined ? null : (
						<span className={cn(PENDING_LEFT, LEFT)}>{timeLeft(end, now)}</span>
					)}
				</div>
				{drawn ? (
					<ReasonHostContext value={host}>
						<ActFace act={given} kind="secondary" />
					</ReasonHostContext>
				) : null}
			</div>
			{line}
		</div>
	);
}
