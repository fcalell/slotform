import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "@slotform/ui-core/cn";
import type { Message, MessageDetail } from "@slotform/ui-core/descriptors";
import {
	CARD,
	FIGURES,
	PRESS_WASH,
	text,
} from "@slotform/ui-core/roster/shared";
import { textStrong } from "@slotform/ui-core/roster/text";
import {
	MESSAGE_BUBBLE,
	MESSAGE_CODE,
	MESSAGE_ENTRY,
	MESSAGE_FOLD,
	MESSAGE_HEAD,
	MESSAGE_LINE,
	MESSAGE_OPEN,
	message,
	STREAM_IN,
} from "@slotform/ui-core/roster/thread";
import { factParts, filled } from "@slotform/ui-core/runs";
import { closeOpenRuns } from "@slotform/ui-core/streaming";
import { memo, type ReactNode, useId, useState } from "react";
import { RunText } from "../../../lib/code.tsx";
import { moment } from "../../../lib/moment.ts";
import { Painted } from "../../../lib/paint.tsx";
import { PartsLine } from "../../../lib/parts-line.tsx";
import { Icon } from "../../atoms/icon/index.tsx";
import { PaintedProse } from "../../atoms/prose/painted.tsx";
import { Turn } from "../../atoms/turn.tsx";
import { Prose } from "../prose/index.tsx";
import { RowBase } from "../row/index.tsx";
import { Attachments } from "./attachments.tsx";

const STACK = "flex flex-col";
const YOURS = "flex flex-col items-end";
const SYSTEM = "flex flex-col items-center justify-center text-center";
const DETAIL = "self-stretch text-start whitespace-pre-wrap";
const FRAMED = "flex flex-col overflow-hidden";
const LINE_TEXT = "inline-flex flex-wrap justify-center min-w-0";
const OPEN = cn("inline-flex items-center min-w-0", PRESS_WASH);
const HEAD = "flex items-baseline";
const BUBBLE = "max-w-4/5";
const BODY = "whitespace-pre-wrap";
const WORDS = "min-w-0";
const TRAIL_END = "max-w-4/5 text-end";
const TIME = "shrink-0 whitespace-nowrap";

function SystemMessage(props: {
	body: string;
	time: ReactNode;
	onOpen?: () => void;
	detail?: MessageDetail;
	arrives?: boolean;
}) {
	const { body, time, onOpen, detail, arrives } = props;
	const [open, setOpen] = useState(false);
	const linesId = useId();
	const words = (
		<span className={cn(text({ role: "meta" }), WORDS)}>{body}</span>
	);
	let line = (
		<p className={cn(MESSAGE_LINE, LINE_TEXT)}>
			{words}
			{time}
		</p>
	);
	if (detail?.fold !== undefined)
		line = (
			<BaseButton
				aria-expanded={open}
				aria-controls={linesId}
				onClick={() => setOpen(!open)}
				className={cn(MESSAGE_OPEN, OPEN)}
			>
				{words}
				{time}
				<Turn name="ChevronDown" fit="meta" turned={!open} by="quarter" />
			</BaseButton>
		);
	else if (onOpen)
		line = (
			<BaseButton onClick={onOpen} className={cn(MESSAGE_OPEN, OPEN)}>
				{words}
				{time}
				<Icon name="ChevronRight" fit="meta" />
			</BaseButton>
		);
	const centred = (
		<div
			className={cn(
				message({ author: "system" }),
				SYSTEM,
				arrives && !detail?.row && STREAM_IN,
			)}
		>
			{line}
			{detail?.code === undefined ? null : (
				<code className={cn(text({ role: "code" }), MESSAGE_CODE, DETAIL)}>
					{detail.code}
				</code>
			)}
			{detail?.fold === undefined ? null : (
				<p
					id={linesId}
					hidden={!open}
					className={cn(text({ role: "meta" }), MESSAGE_FOLD, DETAIL)}
				>
					{detail.fold}
				</p>
			)}
		</div>
	);
	if (detail?.row === undefined) return centred;
	return (
		<div className={cn(MESSAGE_ENTRY, STACK, arrives && STREAM_IN)}>
			{centred}
			<div className={cn(CARD, FRAMED)}>
				<RowBase {...detail.row} />
			</div>
		</div>
	);
}

/** One turn as every Message draws it: a thread's `Message`, or `painted` (a turn while a thread's items are not here, inert: yours a bubble of one phrase's filler over the time's; the other author's its head, the name's filler and the time's, over one clipped line of filler where `name` is set, else that line over the time's filler). */
export const MessageBase = memo(function MessageBase(
	props:
		| (Message & { arrives?: boolean })
		| {
				painted: true;
				author: "you" | "other";
				name?: boolean;
				at?: number;
		  },
) {
	if ("painted" in props) {
		const stamp = (
			<span className={cn(text({ role: "meta" }), FIGURES, TIME)}>
				<Painted role="figure" at={props.at} />
			</span>
		);
		if (props.author === "you")
			return (
				<article inert className={cn(message({ author: "you" }), YOURS)}>
					<div className={cn(MESSAGE_BUBBLE, BUBBLE)}>
						<p className={text({ role: "body" })}>
							<Painted role="phrase" at={props.at} />
						</p>
					</div>
					{stamp}
				</article>
			);
		return (
			<article inert className={cn(message({ author: "other" }), STACK)}>
				{props.name ? (
					<p className={cn(MESSAGE_HEAD, HEAD)}>
						<span
							className={cn(
								text({ role: "body" }),
								textStrong({ role: "body" }),
							)}
						>
							<Painted role="name" at={props.at} />
						</span>
						{stamp}
					</p>
				) : null}
				<PaintedProse lines={1} at={props.at} />
				{props.name ? null : <p className={HEAD}>{stamp}</p>}
			</article>
		);
	}
	const { author, body, at } = props;
	const time = at ? (
		<time dateTime={at} className={cn(text({ role: "meta" }), FIGURES, TIME)}>
			{moment(at)}
		</time>
	) : null;
	if (author === "system")
		return (
			<SystemMessage
				body={body}
				time={time}
				onOpen={props.onOpen}
				detail={props.detail}
				arrives={props.arrives}
			/>
		);
	const { name, attachments, from } = props;
	const attached = attachments?.length ? (
		<Attachments attachments={attachments} end={author === "you"} />
	) : null;
	const line = from?.some(filled) ? (
		<span
			className={cn(
				text({ role: "meta" }),
				WORDS,
				author === "you" && TRAIL_END,
			)}
		>
			<PartsLine
				parts={[
					...factParts(from).map((runs, at) => (
						<RunText key={at} runs={runs} whole fit="name" />
					)),
					...(time ? [time] : []),
				]}
			/>
		</span>
	) : (
		time
	);
	if (author === "you")
		return (
			<article
				className={cn(message({ author }), YOURS, props.arrives && STREAM_IN)}
			>
				{attached}
				{body ? (
					<div className={cn(MESSAGE_BUBBLE, BUBBLE)}>
						<p className={cn(text({ role: "body" }), BODY)}>{body}</p>
					</div>
				) : null}
				{line}
			</article>
		);
	return (
		<article
			className={cn(message({ author }), STACK, props.arrives && STREAM_IN)}
		>
			{name ? (
				<p className={cn(MESSAGE_HEAD, HEAD)}>
					<span
						className={cn(text({ role: "body" }), textStrong({ role: "body" }))}
					>
						{name}
					</span>
					{line}
				</p>
			) : null}
			{attached}
			{body ? (
				<Prose markdown={props.streaming ? closeOpenRuns(body) : body} />
			) : null}
			{name || !line ? null : <p className={HEAD}>{line}</p>}
		</article>
	);
});
