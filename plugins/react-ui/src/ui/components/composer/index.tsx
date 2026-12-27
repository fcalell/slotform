import type {
	IconName,
	LinkAct,
	PickedFile,
} from "@slotform/ui-core/descriptors";
import {
	type KeyboardEvent,
	type ReactNode,
	useEffect,
	useLayoutEffect,
	useRef,
} from "react";
import { type Act, useOneAct } from "../../lib/act.ts";
import { attachedFrom } from "../../lib/picked.ts";
import { toast } from "../../lib/toast.ts";
import { IconButton, TextButton } from "../button/index.tsx";
import { type FileItem, FileLine } from "../files/index.tsx";
import { Icon } from "../icon/index.tsx";

/** Where the text stood: its selection, how far it was scrolled, and whether it had the focus. */
export interface TextPlace {
	start: number;
	end: number;
	scroll: number;
	focused: boolean;
}

/** One line over the message field, such as whom the message goes to. */
export function Strip({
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
	return (
		<div className="flex min-h-9 items-center gap-2 pr-1 pl-3 text-ink-2 text-small">
			{icon && <Icon name={icon} size="small" />}
			<span className="min-w-0 flex-1 text-pretty py-1.5">{children}</span>
			{act && (
				<span className="mr-3">
					<TextButton {...act} />
				</span>
			)}
			{onRemove && (
				<IconButton icon="X" label="Dismiss" place="strip" onAct={onRemove} />
			)}
		</div>
	);
}

/** Speech that becomes text in the field. */
export interface Voice {
	/** What was heard so far. Without it nobody is listening. */
	heard?: string;
	onListen: () => unknown;
	/** Keeps what was heard. */
	onKeep: () => void;
	onCancel: () => void;
}

export interface ComposerProps {
	/** What the field is for. It shows while the field is empty. */
	label: string;
	value: string;
	onChange: (value: string) => void;
	/** `Strip`s over the text. */
	strips?: ReactNode;
	files?: readonly FileItem[];
	/** Hears the files that the person picks, pastes or drops. */
	onAttach?: (files: readonly PickedFile[]) => void;
	onDetach?: (id: string) => void;
	/** An answer is being made. With an empty field, Stop stands where Send stands. */
	working?: boolean;
	onSend: () => unknown;
	onStop?: () => unknown;
	/** Why nothing can be sent now. */
	blocked?: string;
	voice?: Voice;
	/** A new number moves the focus to the field. */
	focus?: number;
	/** Where the text stood when the field was last on screen, as `onPlace` said it. */
	place?: TextPlace;
	onPlace?: (place: TextPlace) => void;
}

const sends = (event: KeyboardEvent) =>
	event.key === "Enter" &&
	(event.metaKey || event.ctrlKey) &&
	!event.nativeEvent.isComposing;

const BARS = [0.45, 0.9, 0.6, 1, 0.5];

function Hearing() {
	return (
		<span
			role="status"
			aria-label="Listening"
			className="flex h-11 shrink-0 items-center gap-0.75 px-2"
		>
			{BARS.map((height, index) => (
				<span
					key={index}
					className="hears w-0.75 rounded-full bg-live"
					style={{
						height: `${height * 1.125}rem`,
						animationDelay: `${index * -170}ms`,
					}}
				/>
			))}
		</span>
	);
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
			onClick={() =>
				blocked === undefined ? onPress() : toast(blocked, { tone: "idle" })
			}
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
	return (
		<li className="relative">
			<img src={src} alt={name} className="size-16 rounded-lg object-cover" />
			{onRemove && (
				<button
					type="button"
					aria-label={`Remove ${name}`}
					onClick={onRemove}
					className="absolute -top-1.5 -right-1.5 reach flex size-6 items-center justify-center rounded-full bg-act text-on-act *:size-3.5!"
				>
					<Icon name="X" line="strong" />
				</button>
			)}
		</li>
	);
}

/** The field in which a message is written: its files, its text, and one button that sends, stops or listens. Enter starts a new line, and Command or Control with Enter sends. */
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
	voice,
	focus,
	place,
	onPlace,
}: ComposerProps) {
	const field = useRef<HTMLTextAreaElement>(null);
	const chooser = useRef<HTMLInputElement>(null);
	const placed = useRef(place);
	const held = useRef(false);
	const heard = useRef(onPlace);
	useLayoutEffect(() => {
		heard.current = onPlace;
	});
	useLayoutEffect(() => {
		const text = field.current;
		const at = placed.current;
		if (!text) return;
		if (at) {
			text.setSelectionRange(at.start, at.end);
			text.scrollTop = at.scroll;
			if (at.focused && document.activeElement === document.body)
				text.focus({ preventScroll: true });
		}
		return () =>
			heard.current?.({
				start: text.selectionStart,
				end: text.selectionEnd,
				scroll: text.scrollTop,
				focused: held.current,
			});
	}, []);
	useEffect(() => {
		if (focus) field.current?.focus();
	}, [focus]);
	const sender = useOneAct("toast", { label: "Send", onAct: onSend });
	const stopper = useOneAct("toast", {
		label: "Stop",
		urgent: true,
		onAct: () => onStop?.(),
	});
	const ready = value.trim() !== "" || files.length > 0;
	const waits = files.some(({ at }) => at !== undefined)
		? "Wait until the files are uploaded."
		: files.some(({ wrong }) => wrong !== undefined)
			? "Remove the files that did not upload."
			: undefined;
	const stops = blocked ?? waits;
	const send = () => {
		if (ready && stops === undefined && sender.pending === undefined)
			sender.press(true);
	};
	const take = (list: FileList) => {
		if (list.length > 0) onAttach?.(Array.from(list, attachedFrom));
	};
	const pictures = files.filter(
		({ src, at, wrong }) => src && at === undefined && !wrong,
	);
	const others = files.filter((file) => !pictures.includes(file));
	const remove = (id: string) => onDetach && (() => onDetach(id));
	const listens = voice?.heard !== undefined;
	return (
		<div className="rounded-xl bg-surface p-0.5 focus-within:outline-2 focus-within:outline-ink-3">
			{onAttach && (
				<input
					ref={chooser}
					type="file"
					multiple
					hidden
					onChange={(event) => {
						if (event.target.files) take(event.target.files);
						event.target.value = "";
					}}
				/>
			)}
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
				<ul className="flex flex-wrap gap-2 p-2">
					{pictures.map((file) => (
						<Thumbnail key={file.id} file={file} onRemove={remove(file.id)} />
					))}
				</ul>
			)}
			<div className="flex items-end">
				{listens ? (
					<IconButton
						icon="X"
						label="Cancel"
						place="field"
						onAct={voice.onCancel}
					/>
				) : (
					onAttach && (
						<IconButton
							icon="Plus"
							label="Attach a file"
							place="field"
							onAct={() => chooser.current?.click()}
						/>
					)
				)}
				<textarea
					ref={field}
					aria-label={label}
					placeholder={listens ? "Listening" : label}
					rows={1}
					readOnly={listens}
					value={
						listens ? [value, voice.heard].filter(Boolean).join(" ") : value
					}
					onChange={(event) => onChange(event.target.value)}
					onKeyDown={(event) => {
						if (!sends(event)) return;
						event.preventDefault();
						send();
					}}
					onFocus={() => {
						held.current = true;
					}}
					onBlur={(event) => {
						if (event.relatedTarget !== null) held.current = false;
					}}
					onPaste={(event) => {
						const { files: pasted } = event.clipboardData;
						if (
							!onAttach ||
							pasted.length === 0 ||
							event.clipboardData.getData("text/plain") !== ""
						)
							return;
						event.preventDefault();
						take(pasted);
					}}
					className={`field-sizing-content max-h-40 min-h-11 min-w-0 flex-1 resize-none bg-transparent py-2.5 text-base text-ink outline-none placeholder:text-ink-3 ${onAttach || listens ? "px-1" : "px-3"}`}
				/>
				{listens ? (
					<>
						<Hearing />
						<Round
							label="Done"
							icon={<Icon name="Check" size="large" line="strong" />}
							onPress={() => {
								voice.onKeep();
								field.current?.focus();
							}}
						/>
					</>
				) : ready || !(working || voice) ? (
					<Round
						label="Send"
						blocked={ready ? stops : "Write something first."}
						pending={sender.pending !== undefined}
						icon={<Icon name="ArrowUp" size="large" line="strong" />}
						onPress={send}
					/>
				) : working ? (
					<Round
						label="Stop"
						blocked={onStop ? undefined : "This cannot be stopped now."}
						pending={stopper.pending !== undefined}
						icon={
							<span className="*:size-3.5!">
								<Icon name="Square" line="strong" solid />
							</span>
						}
						onPress={() => stopper.press(true)}
					/>
				) : (
					<IconButton
						icon="Mic"
						label="Speak"
						place="field"
						onAct={() => voice?.onListen()}
					/>
				)}
			</div>
		</div>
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
