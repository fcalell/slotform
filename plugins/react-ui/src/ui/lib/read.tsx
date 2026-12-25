import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "@slotform/ui-core/cn";
import {
	type Frame,
	FrameHolds,
	useSelections,
} from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import {
	type Datum,
	type Drawn,
	endedSentence,
	isEnded,
	lift,
} from "@slotform/ui-core/read";
import { ROW_RETRY, row } from "@slotform/ui-core/roster/row";
import { text } from "@slotform/ui-core/roster/shared";
import type { ComponentProps, ReactNode } from "react";
import { IconButtonBase } from "../old/atoms/button/glyph.tsx";
import { Icon } from "../old/atoms/icon/index.tsx";
import { Spinner } from "../old/atoms/spinner/index.tsx";
import { ButtonBase } from "../old/components/button/base.tsx";
import { MissingBase } from "../old/components/missing/base.tsx";
import { Text } from "../old/components/text/index.tsx";
import type { Act } from "./act.ts";
import { wiringOf } from "./act.ts";
import { type Empty, EmptyBase, type EmptyFit } from "./empty.tsx";

/** The `data-still` a frame's own box carries while its held read has no data and nothing is coming (not asked for, or paused): its painted shape stands, and nothing breathes or scrambles in it. */
export const stillOf = (frame: Frame): "" | undefined =>
	frame.holds && frame.shape === "still" ? "" : undefined;

/** The `aria-busy` a frame's own box carries while its held read waits. */
export const busyOf = (frame: Frame): true | undefined =>
	frame.holds && frame.shape === "waiting" ? true : undefined;

const ENDED_MARKS = "flex shrink-0 items-center";
const FAILED_MARK = "inline-flex shrink-0 items-center text-danger";
const RETRY_MARK =
	"relative flex shrink-0 items-center justify-center text-ink-meta";
const RETRY_GLYPH = "opacity-0 animate-act-out";
const RETRY_SPIN =
	"absolute inset-0 flex items-center justify-center animate-act-in";

/** What a failed row draws in its value region: the alert, in the danger ink. With a `label` it is named by it (a mark that stands where a sentence would). */
export function FailedMark({ label }: { label?: string }) {
	const mark = <Icon name="CircleAlert" />;
	return label === undefined ? (
		<span className={FAILED_MARK}>{mark}</span>
	) : (
		<span role="img" aria-label={label} className={FAILED_MARK}>
			{mark}
		</span>
	);
}

/** A button that retries a failed read; a press while the retry runs does nothing. */
export function RetryButton({
	busy,
	retry,
	...rest
}: ComponentProps<typeof BaseButton> & {
	busy: boolean;
	retry: () => Promise<unknown>;
}) {
	return (
		<BaseButton
			{...rest}
			onClick={() => {
				if (!busy) void retry();
			}}
		/>
	);
}

/** The sentence a read that ended says, in meta. */
export function EndedLine({ held }: { held: "failed" | "missing" }) {
	const words = useWords();
	return <p className={text({ role: "meta" })}>{endedSentence(words, held)}</p>;
}

/** What a failed cell draws in its value region: the alert, and the retry icon once the read failed (not once it went missing). */
export function FailedRetry(props: {
	held: "failed" | "missing";
	busy: boolean;
}) {
	return (
		<>
			<FailedMark />
			{props.held === "failed" ? <RetryMark busy={props.busy} /> : null}
		</>
	);
}

/** What a failed row draws at its end, where a chevron stands: the retry icon, in its own square, a spinner in its place once the retry has run `--act-delay`. Pressing the row retries. */
export function RetryMark({ busy }: { busy: boolean }) {
	return (
		<span className={cn(ROW_RETRY, RETRY_MARK)}>
			{busy ? (
				<>
					<span className={RETRY_GLYPH}>
						<Icon name="RotateCw" />
					</span>
					<span className={RETRY_SPIN}>
						<Spinner />
					</span>
				</>
			) : (
				<Icon name="RotateCw" />
			)}
		</span>
	);
}

function EmptyShape(props: {
	empty?: { sentence?: Datum<string>; act?: Empty["act"] };
	fit: EmptyFit;
	fill?: boolean;
}) {
	const { empty, fit, fill } = props;
	const words = useWords();
	const [said] = useSelections([
		lift<{ sentence?: string }, "sentence">(empty, ["sentence"]),
	] as const);
	const sentence = empty
		? said.painted
			? words.readEmpty
			: said.value?.sentence
		: words.readEmpty;
	return (
		<EmptyBase
			fit={fit}
			tone="rest"
			fill={fill}
			sentence={sentence}
			act={empty?.act}
		/>
	);
}

/** What a frame draws in place of its body, or its body: the failed, missing and empty shapes; ready, waiting and idle are the loaded tree, its leaves painting. */
export function FrameBody(props: {
	frame: Frame;
	empty?: { sentence?: Datum<string>; act?: Empty["act"] };
	fit?: EmptyFit;
	fill?: boolean;
	noun?: string;
	missing?: string;
	headed?: boolean;
	children?: ReactNode;
}) {
	const {
		frame,
		empty,
		fit = "frame",
		fill,
		noun,
		missing,
		headed,
		children,
	} = props;
	const words = useWords();
	if (frame.shape === "failed") {
		return (
			<EmptyBase
				fit={fit}
				tone="failed"
				sentence={words.readFailed}
				act={{ label: words.retry, onAct: frame.retry }}
				fill={fill}
				headed={headed}
			/>
		);
	}
	if (frame.shape === "missing")
		return (
			<MissingBase
				fit={fit}
				fill={fill}
				noun={noun}
				sentence={missing}
				headed={headed}
			/>
		);
	if (frame.shape === "empty") {
		return <EmptyShape empty={empty} fit={fit} fill={fill} />;
	}
	return <FrameHolds holds={frame.held}>{children}</FrameHolds>;
}

const BUSY = "inline-flex shrink-0 items-center text-ink-meta animate-paint";
const LINE = "flex flex-wrap items-center gap-gap pb-gap";
const LINE_IN_FLOW = cn(row({ state: "rest" }), "flex flex-wrap items-center");
const LINE_IN_VALUE = "flex flex-wrap items-center gap-gap min-h-control";

/** A frame's busy mark, after its heading: a spinner while a read it holds refetches or retries, faded in after `--wait-delay`. */
export function BusyMark({ frame }: { frame: Frame }) {
	if (!(frame.holds && frame.flags && frame.busy)) return null;
	return (
		<span data-busy="" className={BUSY}>
			<Spinner />
		</span>
	);
}

/** One meta sentence with an optional quiet act after it: what a frame says in its head about its read's state. */
export function StateLine(props: {
	sentence: string;
	act?: Act;
	flow?: boolean;
	/** The line is a field's value, in the control's place. */
	lone?: boolean;
}) {
	const { sentence, act, flow, lone } = props;
	return (
		<div className={lone ? LINE_IN_VALUE : flow ? LINE_IN_FLOW : LINE}>
			<Text kind="meta">{sentence}</Text>
			{act ? (
				<ButtonBase
					act="quiet"
					label={act.label}
					onAct={act.onAct}
					{...wiringOf(act)}
				/>
			) : null}
		</div>
	);
}

/** The line under a control whose options have ended: the failed sentence with Retry, or `words.missing`; nothing while they wait, stand still or answered. */
export function OptionsLine(props: {
	drawn: Drawn<unknown>;
	retry: () => Promise<unknown>;
	compact?: boolean;
	/** The field's value: the line stands in the control's place, in the value column. */
	lone?: boolean;
}) {
	const { drawn, retry, compact, lone } = props;
	const words = useWords();
	if (!drawn.painted) return null;
	if (compact && isEnded(drawn.phase)) {
		const failed = drawn.phase === "failed";
		return (
			<span className={ENDED_MARKS}>
				<FailedMark label={failed ? words.readFailed : words.missing} />
				{failed ? (
					<IconButtonBase
						icon="RotateCw"
						label={words.retry}
						onClick={() => void retry()}
					/>
				) : null}
			</span>
		);
	}
	if (drawn.phase === "failed") {
		return (
			<StateLine
				flow={!lone}
				lone={lone}
				sentence={words.readFailed}
				act={{ label: words.retry, onAct: retry }}
			/>
		);
	}
	return drawn.phase === "missing" ? (
		<StateLine flow={!lone} lone={lone} sentence={words.missing} />
	) : null;
}

/** The line under a frame's heading row when a read it holds has data it could not refresh (stale, with Retry, pending while it runs) or waits for a connection (paused, nothing to press). */
export function FrameLine({
	frame,
	flow,
}: {
	frame: Frame;
	/** The line stands among a form's gapped children, which are its room. */
	flow?: boolean;
}) {
	const words = useWords();
	if (!frame.holds) return null;
	if (frame.stale) {
		return (
			<StateLine
				flow={flow}
				sentence={words.readStale}
				act={{ label: words.retry, onAct: frame.retry }}
			/>
		);
	}
	return frame.paused ? (
		<StateLine flow={flow} sentence={words.readPaused} />
	) : null;
}
