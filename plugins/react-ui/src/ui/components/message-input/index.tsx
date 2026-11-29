import { cn } from "@slotform/ui-core/cn";
import type {
	Attachment,
	Notice,
	PickedFile,
} from "@slotform/ui-core/descriptors";
import { FieldDisabled } from "@slotform/ui-core/react/field";
import { useWords } from "@slotform/ui-core/react/words";
import { field, fieldValue } from "@slotform/ui-core/roster/input";
import { FLOW_IN, text, YIELDS_FIRST } from "@slotform/ui-core/roster/shared";
import {
	MESSAGE_ATTACH_REGION,
	MESSAGE_INPUT,
	MESSAGE_INPUT_BOX,
	MESSAGE_INPUT_CHIPS,
	MESSAGE_INPUT_FIELD_CHIPS,
	MESSAGE_INPUT_FIELD_VALUE,
	MESSAGE_INPUT_FOOT,
	MESSAGE_INPUT_ROW,
	MESSAGE_INPUT_TEXT,
	MESSAGE_INPUT_VALUE,
	MESSAGE_NOTICE,
	MESSAGE_NOTICE_TEXT,
	THREAD_COLUMN,
} from "@slotform/ui-core/roster/thread";
import {
	type ChangeEvent,
	type ClipboardEvent,
	type KeyboardEvent,
	type MouseEvent,
	type ReactNode,
	useRef,
	useState,
} from "react";
import { IconButtonBase } from "../../atoms/button/glyph.tsx";
import { ButtonLink } from "../../atoms/button/link.tsx";
import { useAct, wiringOf } from "../../lib/act.ts";
import type { Closed } from "../../lib/closed.ts";
import { ActInert } from "../../lib/form.ts";
import { useTouch } from "../../lib/media.ts";
import { BOX_FOCUS, useModality } from "../../lib/modality.ts";
import { attachedFrom } from "../../lib/picked.ts";
import { ButtonBase } from "../button/base.tsx";
import { Button } from "../button/index.tsx";
import { BOX_HOVER_VALUE } from "../input/base.tsx";
import { chosenFiles, fileDrop } from "../input/drop.ts";
import { Attachments } from "../message/attachments.tsx";

const ROOT = "flex flex-col w-full";
const STACK = "flex flex-col";
const BOX_DISABLED = "bg-fill-disabled";
const FIELD_BOX = "flex flex-col justify-center grow min-w-0";
const VALUE =
	"block w-full resize-none field-sizing-content overflow-y-auto outline-none placeholder:text-ink-meta disabled:text-ink-disabled disabled:placeholder:text-ink-disabled";
const ROW = "flex items-end";
const OVER = "border-edge-hover";
const FOOT = "flex items-center";
const SPACER = "grow";
const ACTS = "flex items-center min-w-0 max-w-full";
const ACTS_ICON = "flex items-center shrink-0";
const NOTICE = "flex items-center";
const NOTICE_TEXT = `grow ${YIELDS_FIRST} min-w-0`;
const ATTACH_REGION = "shrink-0";

/** Where a message is written and sent. */
export interface MessageInputProps extends Closed {
	/** The text being written (text; wraps). */
	value: string;
	/** Hears every keystroke's value. */
	onChange: (value: string) => void;
	/** The files going with the message: an attachment with `src` a thumbnail, one without a chip of its name. */
	attachments?: readonly Attachment[];
	/** Hears the files the viewer brings: the attach act opens the system's file dialog before the text, and a file pasted into the text or dropped on the input comes the same way. Turn each into an `Attachment` and pass it back. */
	onAttach?: (files: readonly PickedFile[]) => void;
	/** Removes an attachment by its id: each carries its remove act. */
	onDetach?: (id: string) => void;
	/** The hint drawn while the text is empty; never the field's name (a short phrase; wraps). */
	placeholder?: string;
	/** A sentence under the input, with its one act. */
	notice?: Notice;
	/** An answer is coming: Stop stands before Send, and Send still sends. */
	working?: boolean;
	/** Sends the text; inert while it is empty. Enter sends on the desktop, Shift+Enter breaks the line. */
	onSend: () => unknown;
	/** Stops the answer; without it Stop is drawn inert. */
	onStop?: () => unknown;
	/** Nothing can be written or sent: the disabled fill and ink, the attach act inert in its place. */
	disabled?: boolean;
}

/** On the desktop one box (its attachments, the text growing to eight lines and scrolling past them, then the attach act, Stop while an answer comes, and Send), the notice under it at the text's x; on touch one row (attach, the field growing upward, Stop's icon act while an answer comes, Send's icon act), the notice under it in the same columns. */
export function MessageInput({
	value,
	onChange,
	attachments,
	onAttach,
	onDetach,
	placeholder,
	notice,
	working,
	onSend,
	onStop,
	disabled,
}: MessageInputProps) {
	useModality();
	const words = useWords();
	const touch = useTouch();
	const column = !touch && THREAD_COLUMN;
	const empty = value.trim() === "";
	const sendable = !empty && !disabled;
	const textField = useRef<HTMLTextAreaElement>(null);
	const chooser = useRef<HTMLInputElement>(null);
	const [over, setOver] = useState(false);
	const acting = useAct<"send" | "stop">("toast");
	const sending = acting.pending === "send";
	const stopping = acting.pending === "stop";
	const send = () => {
		acting.attempt("send", { onAct: onSend });
		textField.current?.focus();
	};
	const stop = () => {
		acting.attempt("stop", { onAct: () => onStop?.() });
		textField.current?.focus();
	};
	const take = (files: ArrayLike<File>) => {
		if (files.length > 0) onAttach?.(Array.from(files, attachedFrom));
	};
	const choose = (event: ChangeEvent<HTMLInputElement>) =>
		take(chosenFiles(event));
	const paste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
		if (
			event.clipboardData.files.length === 0 ||
			event.clipboardData.getData("text/plain") !== ""
		)
			return;
		event.preventDefault();
		take(event.clipboardData.files);
	};
	const dropping = onAttach && !disabled ? fileDrop(setOver, take) : undefined;
	const focusText = (event: MouseEvent<HTMLDivElement>) => {
		const area = textField.current;
		if (!area || event.target === area) return;
		if (event.target instanceof Element && event.target.closest("button, a"))
			return;
		event.preventDefault();
		area.focus();
		area.setSelectionRange(area.value.length, area.value.length);
	};
	const keyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
		if (touch || event.key !== "Enter" || event.shiftKey) return;
		if (event.nativeEvent.isComposing) return;
		event.preventDefault();
		if (sendable && !sending) send();
	};
	const box = cn(
		BOX_FOCUS,
		disabled ? BOX_DISABLED : BOX_HOVER_VALUE,
		over && OVER,
	);
	const attach = onAttach ? (
		<FieldDisabled value={disabled === true}>
			<Button
				glyph
				icon="Paperclip"
				label={words.attach}
				onAct={() => chooser.current?.click()}
			/>
		</FieldDisabled>
	) : null;
	const chips =
		attachments && attachments.length > 0 ? (
			<Attachments
				attachments={attachments}
				onRemove={onDetach}
				fallback={textField}
			/>
		) : null;
	const textarea = (
		<textarea
			ref={textField}
			value={value}
			onChange={(event) => onChange(event.target.value)}
			onKeyDown={keyDown}
			onPaste={onAttach && paste}
			aria-label={words.message}
			placeholder={placeholder}
			disabled={disabled}
			className={cn(
				fieldValue({ kind: "text" }),
				MESSAGE_INPUT_VALUE,
				VALUE,
				touch ? [MESSAGE_INPUT_FIELD_VALUE, "grow"] : MESSAGE_INPUT_TEXT,
			)}
		/>
	);
	let stopAct: ReactNode = null;
	if (working && touch)
		stopAct = (
			<IconButtonBase
				icon="CircleStop"
				label={words.stop}
				onClick={stop}
				pending={stopping}
				disabled={!onStop}
			/>
		);
	else if (working)
		stopAct = (
			<ActInert value={!onStop}>
				<ButtonBase
					act="secondary"
					label={words.stop}
					onAct={stop}
					pending={stopping}
				/>
			</ActInert>
		);
	const acts = (
		<div
			className={cn(
				touch ? MESSAGE_INPUT_ROW : MESSAGE_INPUT_FOOT,
				touch ? ACTS_ICON : ACTS,
			)}
		>
			{stopAct}
			{touch ? (
				<IconButtonBase
					icon="Send"
					label={words.send}
					onClick={send}
					pending={sending}
					disabled={!sendable}
				/>
			) : (
				<ActInert value={!sendable}>
					<ButtonBase
						act="primary"
						label={words.send}
						onAct={send}
						pending={sending}
					/>
				</ActInert>
			)}
		</div>
	);
	const noticed = notice?.act;
	let act: ReactNode = null;
	if (noticed && "href" in noticed)
		act = (
			<ButtonLink act="secondary" label={noticed.label} href={noticed.href} />
		);
	else if (noticed)
		act = (
			<ButtonBase
				act="secondary"
				label={noticed.label}
				onAct={noticed.onAct}
				blocked={noticed.blocked}
				{...wiringOf(noticed)}
			/>
		);
	let input: ReactNode;
	let under: ReactNode = null;
	if (touch) {
		input = (
			<div className={cn(MESSAGE_INPUT_ROW, ROW)}>
				{attach}
				{/* biome-ignore lint/a11y/noStaticElementInteractions: a pointer shortcut to the text; the keyboard reaches the text itself */}
				<div
					onDragOver={dropping?.onDragOver}
					onDragLeave={dropping?.onDragLeave}
					onDrop={dropping?.onDrop}
					onMouseDown={focusText}
					className={cn(
						field({ trailing: "none", state: "rest" }),
						FIELD_BOX,
						box,
					)}
				>
					{chips ? (
						<div className={MESSAGE_INPUT_FIELD_CHIPS}>{chips}</div>
					) : null}
					{textarea}
				</div>
				{acts}
			</div>
		);
		if (notice)
			under = (
				<div className={cn(MESSAGE_INPUT_ROW, NOTICE, FLOW_IN)}>
					{attach ? (
						<span
							aria-hidden
							className={cn(MESSAGE_ATTACH_REGION, ATTACH_REGION)}
						/>
					) : null}
					<p
						className={cn(
							text({ role: "meta" }),
							MESSAGE_NOTICE_TEXT,
							NOTICE_TEXT,
						)}
					>
						{notice.sentence}
					</p>
					{act}
				</div>
			);
	} else {
		input = (
			// biome-ignore lint/a11y/noStaticElementInteractions: a pointer shortcut to the text; the keyboard reaches the text itself
			<div
				onDragOver={dropping?.onDragOver}
				onDragLeave={dropping?.onDragLeave}
				onDrop={dropping?.onDrop}
				onMouseDown={focusText}
				className={cn(MESSAGE_INPUT_BOX, STACK, box)}
			>
				{chips ? <div className={MESSAGE_INPUT_CHIPS}>{chips}</div> : null}
				{textarea}
				<div className={cn(MESSAGE_INPUT_FOOT, FOOT)}>
					{attach}
					<span className={SPACER} />
					{acts}
				</div>
			</div>
		);
		if (notice)
			under = (
				<div className={cn(MESSAGE_NOTICE, NOTICE, FLOW_IN)}>
					<p className={cn(text({ role: "meta" }), NOTICE_TEXT)}>
						{notice.sentence}
					</p>
					{act}
				</div>
			);
	}
	return (
		<div className={cn(MESSAGE_INPUT, ROOT, column)}>
			{onAttach ? (
				<input ref={chooser} type="file" multiple hidden onChange={choose} />
			) : null}
			{input}
			{under}
		</div>
	);
}
