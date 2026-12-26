import { cn } from "@slotform/ui-core/cn";
import type {
	Attachment,
	Notice,
	PickedFile,
} from "@slotform/ui-core/descriptors";
import { FieldDisabled } from "@slotform/ui-core/react/field";
import { useWords } from "@slotform/ui-core/react/words";
import { fieldValue } from "@slotform/ui-core/roster/input";
import { FLOW_IN, text } from "@slotform/ui-core/roster/shared";
import {
	MESSAGE_INPUT,
	MESSAGE_INPUT_BOX,
	MESSAGE_INPUT_CHIPS,
	MESSAGE_INPUT_FOOT,
	MESSAGE_INPUT_TEXT,
	MESSAGE_INPUT_VALUE,
	MESSAGE_NOTICE,
	THREAD_COLUMN,
} from "@slotform/ui-core/roster/thread";
import {
	type ChangeEvent,
	type ClipboardEvent,
	type KeyboardEvent,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { useOneAct } from "../../../lib/act.ts";
import type { Closed } from "../../../lib/closed.ts";
import { ActInert } from "../../../lib/form.ts";
import { BOX_FOCUS, useModality } from "../../../lib/modality.ts";
import { attachedFrom } from "../../../lib/picked.ts";
import { ButtonBase } from "../button/base.tsx";
import { ActFace } from "../button/face.tsx";
import { Button } from "../button/index.tsx";
import { BOX_HOVER_VALUE } from "../input/base.tsx";
import { chosenFiles, fileDrop } from "../../../lib/drop.ts";
import { Attachments } from "../message/attachments.tsx";

const ROOT = "@container/composer flex flex-col w-full";
const STACK = "flex flex-col min-w-0";
const BOX_DISABLED = "bg-fill-disabled";
const VALUE =
	"block w-full resize-none field-sizing-content overflow-y-auto outline-none placeholder:text-ink-meta disabled:text-ink-disabled disabled:placeholder:text-ink-disabled";
const OVER = "border-edge-hover";
const FOOT = "flex items-center";
const SPACER = "grow";
const ACTS = "flex items-center min-w-0 max-w-full";
const KEYS = "shrink-0 text-ink-meta @max-region-min/composer:hidden";
const NOTICE = "flex items-center";
const NOTICE_TEXT = "grow min-w-0";

const APPLE = /Mac|iPhone|iPad/;

function onApple(): boolean {
	return typeof navigator !== "undefined" && APPLE.test(navigator.userAgent);
}

function sendsBy(event: KeyboardEvent<HTMLTextAreaElement>): boolean {
	if (event.key !== "Enter" || event.shiftKey || event.altKey) return false;
	if (event.nativeEvent.isComposing || event.keyCode === 229) return false;
	return event.ctrlKey || event.metaKey;
}

/** Where the text's caret and selection stood (offsets in the text), how far it was scrolled, and whether it held focus. */
export interface TextPlace {
	start: number;
	end: number;
	scroll: number;
	focused: boolean;
}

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
	/** Sends the text; inert while it is empty. Enter breaks the line in every host; Ctrl+Enter or Command+Enter sends as Send does, never while an input method is composing and never twice while a send is pending. */
	onSend: () => unknown;
	/** Stops the answer; without it Stop is drawn inert. */
	onStop?: () => unknown;
	/** Nothing can be written or sent: the disabled fill and ink, the attach act inert in its place. */
	disabled?: boolean;
	/** Where the text stood when this input last unmounted, given back as `onPlace` heard it: the input mounts again with that caret, selection and scroll, and takes focus when it held it and nothing else holds it now. */
	place?: TextPlace;
	/** Hears the caret, the selection, the scroll and focus as the input unmounts, however they last moved (typing, an input method, a paste, a script), to keep them beside the draft. */
	onPlace?: (place: TextPlace) => void;
}

/** One box at every width and pointer (its attachments, the text growing to eight lines and scrolling past them, then the attach act, the send shortcut, Stop while an answer comes, and Send), the notice under it; the text stays mounted through any resize, so the draft, caret and focus carry. */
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
	place,
	onPlace,
}: MessageInputProps) {
	useModality();
	const field = useRef<HTMLTextAreaElement>(null);
	const placed = useRef(place);
	const scrolled = useRef(place?.scroll ?? 0);
	const held = useRef(false);
	const heard = useRef(onPlace);
	useLayoutEffect(() => {
		heard.current = onPlace;
	});
	useLayoutEffect(() => {
		const at = placed.current;
		const text = field.current;
		if (!text) return;
		if (at) {
			const length = text.value.length;
			text.setSelectionRange(
				Math.min(at.start, length),
				Math.min(at.end, length),
			);
			text.scrollTop = at.scroll;
			const active = document.activeElement;
			if (at.focused && (active === null || active === document.body))
				text.focus({ preventScroll: true });
		}
		return () =>
			heard.current?.({
				start: text.selectionStart,
				end: text.selectionEnd,
				scroll: scrolled.current,
				focused: held.current,
			});
	}, []);
	const words = useWords();
	const empty = value.trim() === "";
	const sendable = !empty && !disabled;
	const chooser = useRef<HTMLInputElement>(null);
	const [over, setOver] = useState(false);
	const sender = useOneAct("toast", { onAct: onSend });
	const stopper = useOneAct("toast", { onAct: () => onStop?.() });
	const sending = sender.pending !== undefined;
	const stopping = stopper.pending !== undefined;
	const send = () => {
		if (!sendable || sending) return;
		sender.press(true);
	};
	const stop = () => {
		stopper.press(true);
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
	const keyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
		if (!sendsBy(event)) return;
		event.preventDefault();
		send();
	};
	const apple = onApple();
	const keys = apple ? words.sendKeysApple : words.sendKeys;
	const shortcut = apple ? "Meta+Enter" : "Control+Enter";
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
			<Attachments attachments={attachments} onRemove={onDetach} />
		) : null;
	const stopAct = working ? (
		<ActInert value={!onStop}>
			<ButtonBase
				act="secondary"
				label={words.stop}
				onAct={stop}
				pending={stopping}
			/>
		</ActInert>
	) : null;
	const act = notice?.act ? (
		<ActFace act={notice.act} kind="secondary" />
	) : null;
	return (
		<div className={cn(MESSAGE_INPUT, ROOT, THREAD_COLUMN)}>
			{onAttach ? (
				<input ref={chooser} type="file" multiple hidden onChange={choose} />
			) : null}
			<fieldset
				onDragOver={dropping?.onDragOver}
				onDragLeave={dropping?.onDragLeave}
				onDrop={dropping?.onDrop}
				className={cn(
					MESSAGE_INPUT_BOX,
					STACK,
					BOX_FOCUS,
					disabled ? BOX_DISABLED : BOX_HOVER_VALUE,
					over && OVER,
				)}
			>
				{chips ? <div className={MESSAGE_INPUT_CHIPS}>{chips}</div> : null}
				<textarea
					ref={field}
					value={value}
					onChange={(event) => onChange(event.target.value)}
					onKeyDown={keyDown}
					onScroll={(event) => {
						scrolled.current = event.currentTarget.scrollTop;
					}}
					onFocus={() => {
						held.current = true;
					}}
					onBlur={(event) => {
						if (event.relatedTarget !== null) held.current = false;
					}}
					onPaste={onAttach && paste}
					aria-label={words.message}
					placeholder={placeholder}
					disabled={disabled}
					className={cn(
						fieldValue({ kind: "text" }),
						MESSAGE_INPUT_VALUE,
						VALUE,
						MESSAGE_INPUT_TEXT,
					)}
				/>
				<div className={cn(MESSAGE_INPUT_FOOT, FOOT)}>
					{attach}
					<span className={SPACER} />
					<div className={cn(MESSAGE_INPUT_FOOT, ACTS)}>
						<kbd aria-hidden className={cn(text({ role: "meta" }), KEYS)}>
							{keys}
						</kbd>
						{stopAct}
						<ActInert value={!sendable}>
							<ButtonBase
								act="primary"
								label={words.send}
								onAct={send}
								pending={sending}
								aria-keyshortcuts={shortcut}
							/>
						</ActInert>
					</div>
				</div>
			</fieldset>
			{notice ? (
				<div className={cn(MESSAGE_NOTICE, NOTICE, FLOW_IN)}>
					<p className={cn(text({ role: "meta" }), NOTICE_TEXT)}>
						{notice.sentence}
					</p>
					{act}
				</div>
			) : null}
		</div>
	);
}
