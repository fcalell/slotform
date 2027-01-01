import type {
	IconName,
	LinkAct,
	PickedFile,
} from "@slotform/ui-core/descriptors";
import { isComposing, matchesShortcut } from "@ui-sdk/core";
import {
	FileInput,
	FileInputDropzone,
	FileInputTrigger,
} from "@ui-sdk/react/file-input";
import {
	type KeyboardEvent,
	type ReactNode,
	use,
	useCallback,
	useEffect,
	useEffectEvent,
	useLayoutEffect,
	useRef,
} from "react";
import { type Act, useOneAct } from "../../lib/act.ts";
import { takeFiles } from "../../lib/drop.ts";
import { UiLocale } from "../../lib/locale.ts";
import { toast } from "../../lib/toast.ts";
import { Button, ButtonIcon, ButtonText } from "../button/index.tsx";
import { iconButton } from "../button/press.tsx";
import { type FileItem, FileLine } from "../files/index.tsx";
import { Icon } from "../icon/index.tsx";
import { Sound, type TalkState } from "../sound/index.tsx";

/** Where the text stood: its selection, how far it was scrolled, and whether it had the focus. */
export interface TextPlace {
	start: number;
	end: number;
	scroll: number;
	focused: boolean;
}

/** One line over the message field, such as whom the message goes to. */
export function ComposerStrip({
	icon,
	act,
	onRemove,
	children,
}: {
	icon?: IconName;
	act?: Act | LinkAct;
	/** Takes the line away. */
	onRemove?: () => void;
	children: ReactNode;
}) {
	const { labels } = use(UiLocale);
	return (
		<div className="flex min-h-9 items-center gap-2 pr-1 pl-3 text-ink-2 text-small">
			{icon && <Icon name={icon} size="small" />}
			<span className="min-w-0 flex-1 text-pretty py-1.5">{children}</span>
			{act && (
				<span className="mr-3">
					<ButtonText {...act} />
				</span>
			)}
			{onRemove && (
				<ButtonIcon
					icon="X"
					label={labels.dismiss}
					place="strip"
					onAct={onRemove}
				/>
			)}
		</div>
	);
}

/** Speech that becomes text in the field. */
export interface Dictation {
	/** What was heard so far. Without it nobody is listening. */
	heard?: string;
	onListen: () => unknown;
	/** Keeps what was heard. */
	onKeep: () => void;
	onCancel: () => void;
}

/** A talk aloud, for which the field shows how it goes. */
export interface Talk {
	/** How the talk goes. Without it there is none. */
	state?: TalkState;
	/** The microphone is off. The other side can still speak. */
	muted?: boolean;
	onStart: () => unknown;
	/** Without it the microphone cannot be turned off here, such as in a talk that another program of this device hears. */
	onMute?: () => void;
	onEnd: () => unknown;
}

export interface ComposerProps {
	/** What the field is for. It shows while the field is empty. */
	label: string;
	value: string;
	onChange: (value: string) => void;
	/** `ComposerStrip` elements above the text. */
	strips?: ReactNode;
	files?: readonly FileItem[];
	/** Hears the files that the person picks, pastes or drops. */
	onAttach?: (files: readonly PickedFile[]) => void;
	onDetach?: (id: string) => void;
	/** An answer is being made. With an empty field, Stop stands at its end. */
	working?: boolean;
	onSend: () => unknown;
	onStop?: () => unknown;
	/** Why nothing can be sent now. */
	blocked?: string;
	dictation?: Dictation;
	talk?: Talk;
	/** A new number moves the focus to the field. */
	focus?: number;
	/** Where the text stood when the field was last on screen, as `onPlace` said it. */
	place?: TextPlace;
	onPlace?: (place: TextPlace) => void;
}

function textPlace(text: HTMLTextAreaElement): TextPlace {
	return {
		start: text.selectionStart,
		end: text.selectionEnd,
		scroll: text.scrollTop,
		focused: text.ownerDocument.activeElement === text,
	};
}

const sends = (event: KeyboardEvent) =>
	!event.defaultPrevented &&
	!isComposing(event) &&
	matchesShortcut(event.nativeEvent, "Control+Enter Meta+Enter");

function roundAction(blocked: string | undefined, press: () => void) {
	return {
		blocked,
		onPress: () =>
			blocked === undefined ? press() : toast(blocked, { tone: "idle" }),
	};
}

function Round({
	icon,
	label,
	blocked,
	pending,
	onPress,
}: {
	icon: ReactNode;
	label: string;
	blocked?: string;
	pending?: boolean;
	onPress: () => void;
}) {
	return (
		<button
			type="button"
			aria-label={label}
			title={blocked ?? label}
			aria-description={blocked}
			aria-disabled={blocked !== undefined || pending || undefined}
			aria-busy={pending || undefined}
			onClick={onPress}
			className={`inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-act text-on-act ${blocked !== undefined || pending ? "opacity-35" : ""}`}
		>
			{icon}
		</button>
	);
}

function Thumbnail({
	file: { name, src },
	onRemove,
}: {
	file: FileItem;
	onRemove?: () => void;
}) {
	const { labels } = use(UiLocale);
	return (
		<li className="relative">
			<img src={src} alt={name} className="size-16 rounded-lg object-cover" />
			{onRemove && (
				<button
					type="button"
					aria-label={labels.remove(name)}
					onClick={onRemove}
					className="absolute -top-1.5 -right-1.5 z-1 reach flex size-6 items-center justify-center rounded-full bg-act text-on-act *:size-3.5!"
				>
					<Icon name="X" line="strong" />
				</button>
			)}
		</li>
	);
}

/** The field in which a message is written: its files, its text, and one button that sends or stops. While it is empty the person can dictate into it, or talk. Enter starts a new line, and Command or Control with Enter sends. */
export function Composer({
	label,
	value,
	onChange,
	strips,
	files = [],
	onAttach,
	onDetach,
	working,
	onSend,
	onStop,
	blocked,
	dictation,
	talk,
	focus,
	place,
	onPlace,
}: ComposerProps) {
	const { labels } = use(UiLocale);
	const field = useRef<HTMLTextAreaElement>(null);
	const placed = useRef(place);
	const bind = useCallback((text: HTMLTextAreaElement | null) => {
		field.current = text;
		if (!text) return;
		const at = placed.current;
		if (at) {
			text.setSelectionRange(at.start, at.end);
			text.scrollTop = at.scroll;
			const doc = text.ownerDocument;
			if (at.focused && doc.activeElement === doc.body)
				text.focus({ preventScroll: true });
		}
		return () => {
			placed.current = textPlace(text);
			field.current = null;
		};
	}, []);
	const remember = useEffectEvent(() => {
		const text = field.current;
		if (text) onPlace?.(textPlace(text));
	});
	useLayoutEffect(() => () => remember(), []);
	useEffect(() => {
		if (focus) field.current?.focus();
	}, [focus]);
	const sender = useOneAct("toast", { label: labels.send, onAct: onSend });
	const stopper = useOneAct("toast", {
		label: labels.stop,
		urgent: true,
		onAct: () => onStop?.(),
	});
	const ready = value.trim() !== "" || files.length > 0;
	const waits = files.some(({ at }) => at !== undefined)
		? labels.waitForFiles
		: files.some(({ wrong }) => wrong !== undefined)
			? labels.removeFailedFiles
			: undefined;
	const listens = dictation?.heard !== undefined;
	const talking = talk?.state;
	const state = listens ? "hearing" : talking;
	const placeholder = state ? labels.talkState[state] : label;
	const reason = ready ? (blocked ?? waits) : labels.writeFirst;
	const send =
		!listens && (ready || !(working || dictation || talk))
			? roundAction(reason, () => {
					if (sender.pending === undefined) sender.press(true);
				})
			: undefined;
	const stop = roundAction(onStop ? undefined : labels.cannotStop, () =>
		stopper.press(true),
	);
	const pictures = files.filter(
		({ src, at, wrong }) => src && at === undefined && !wrong,
	);
	const others = files.filter((file) => !pictures.includes(file));
	const remove = (id: string) => onDetach && (() => onDetach(id));
	const content = (
		<div className="rounded-xl bg-surface p-0.5 focus-within:outline-2 focus-within:outline-ink-3">
			{strips}
			{others.length > 0 && (
				<ul>
					{others.map((file) => (
						<li key={file.id}>
							<FileLine file={file} onRemove={remove(file.id)} />
						</li>
					))}
				</ul>
			)}
			{pictures.length > 0 && (
				<ul className="isolate flex flex-wrap gap-2 p-2">
					{pictures.map((file) => (
						<Thumbnail key={file.id} file={file} onRemove={remove(file.id)} />
					))}
				</ul>
			)}
			<div className="flex items-end">
				{listens ? (
					<ButtonIcon
						icon="X"
						label={labels.cancel}
						place="field"
						onAct={dictation.onCancel}
					/>
				) : (
					onAttach && (
						<FileInputTrigger
							{...iconButton("Plus", "field")}
							aria-label={labels.attachAFile}
							title={labels.attachAFile}
						/>
					)
				)}
				<textarea
					ref={bind}
					aria-label={label}
					placeholder={placeholder}
					rows={1}
					readOnly={listens}
					value={
						listens ? [value, dictation.heard].filter(Boolean).join(" ") : value
					}
					onChange={(event) => onChange(event.target.value)}
					onKeyDown={(event) => {
						if (!send || !sends(event)) return;
						event.preventDefault();
						if (!event.repeat) send.onPress();
					}}
					onPasteCapture={(event) => {
						const data = event.clipboardData;
						if (
							onAttach &&
							data.files.length &&
							data.getData("text/plain") !== ""
						)
							event.stopPropagation();
					}}
					className={`field-sizing-content max-h-40 min-h-11 min-w-0 flex-1 resize-none bg-transparent py-2.5 text-base text-ink outline-none placeholder:text-ink-3 ${onAttach || listens ? "px-1" : "px-3"}`}
				/>
				{listens ? (
					<>
						<Sound state="hearing" />
						<Round
							label={labels.done}
							icon={<Icon name="Check" size="large" line="strong" />}
							onPress={() => {
								dictation.onKeep();
								field.current?.focus();
							}}
						/>
					</>
				) : talk && talking ? (
					<>
						{ready ? (
							<ButtonIcon
								icon="ArrowUp"
								label={labels.send}
								place="field"
								blocked={reason}
								onAct={onSend}
							/>
						) : (
							<>
								<Sound state={talking} />
								{talk.onMute && (
									<ButtonIcon
										icon={talk.muted ? "MicOff" : "Mic"}
										label={talk.muted ? labels.unmute : labels.mute}
										place="field"
										onAct={talk.onMute}
									/>
								)}
							</>
						)}
						<Button
							label={labels.end}
							primary
							narrow
							urgent
							onAct={talk.onEnd}
						/>
					</>
				) : send ? (
					<Round
						label={labels.send}
						{...send}
						pending={sender.pending !== undefined}
						icon={<Icon name="ArrowUp" size="large" line="strong" />}
					/>
				) : (
					<>
						{dictation && (
							<ButtonIcon
								icon="Mic"
								label={labels.dictate}
								place="field"
								onAct={dictation.onListen}
							/>
						)}
						{talk && (
							<ButtonIcon
								icon="AudioLines"
								label={labels.talk}
								place="field"
								onAct={talk.onStart}
							/>
						)}
						{working && (
							<Round
								label={labels.stop}
								{...stop}
								pending={stopper.pending !== undefined}
								icon={
									<span className="*:size-3.5!">
										<Icon name="Square" line="strong" solid />
									</span>
								}
							/>
						)}
					</>
				)}
			</div>
		</div>
	);
	if (!onAttach) return content;
	return (
		<FileInput
			multiple
			onValueChange={takeFiles(onAttach)}
			className="contents"
		>
			<FileInputDropzone className="contents">{content}</FileInputDropzone>
		</FileInput>
	);
}

/** The field before it is opened: a press goes to the conversation. */
export function ComposerButton({
	label,
	voice,
	onOpen,
}: {
	label: string;
	/** The person can speak there. */
	voice?: boolean;
	onOpen: () => void;
}) {
	return (
		<button
			type="button"
			onClick={onOpen}
			className="flex h-12 w-full items-center rounded-xl bg-surface px-4 text-left text-base text-ink-2 hover:bg-pressed"
		>
			<span className="flex-1">{label}</span>
			{voice && <Icon name="Mic" size="large" />}
		</button>
	);
}
