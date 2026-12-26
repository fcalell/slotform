import type { PickedFile } from "@slotform/ui-core/descriptors";
import {
	type ChangeEvent,
	type KeyboardEvent,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { useHeld } from "../../lib/act.ts";
import { chosenFiles, fileDrop } from "../../lib/drop.ts";
import { attachedFrom } from "../../lib/picked.ts";
import { IconButton } from "../button/index.tsx";
import { ActBox } from "../copy/index.tsx";
import { type FileItem, FileLine } from "../files/index.tsx";
import { Icon } from "../icon/index.tsx";
import { useSetting } from "../setting/index.tsx";

const CONTROL =
	"min-h-11 w-full rounded-xl bg-surface px-3 text-body text-ink outline-none placeholder:text-ink-3 focus-visible:outline-2 focus-visible:outline-ink-3 @min-[900px]/app:min-h-9";
const LONG =
	"field-sizing-content block min-h-18! resize-none py-2.5 @min-[900px]/app:min-h-16! @min-[900px]/app:py-1.5";

export interface TextBoxProps {
	/** What it holds. Inside a `Setting` its label is taken. */
	label?: string;
	value: string;
	placeholder?: string;
	/** The text is a command, a path or an address. */
	mono?: boolean;
	/** The text strong, for the name of a part. */
	strong?: boolean;
	/** The text takes several lines. */
	long?: boolean;
	/** Hears each key. Without it the text is heard when the person leaves the field, and Escape takes it back. */
	live?: boolean;
	/** The text is hidden. */
	secret?: boolean;
	/** Stands before a number, such as "€". */
	unit?: string;
	/** The field takes the focus when it appears. */
	focus?: boolean;
	/** Says why a text cannot be kept. It is then not heard. */
	wrong?: (value: string) => string | undefined;
	/** The value is wrong, and the reason stands elsewhere. */
	bad?: boolean;
	/** The new text shows while a promise that it returns is open, and goes back if it fails. */
	onSave: (value: string) => unknown;
}

function Box({
	label,
	value: given,
	placeholder,
	mono,
	long,
	live,
	secret,
	unit,
	focus,
	wrong,
	bad,
	className,
	onSave,
}: Omit<TextBoxProps, "strong"> & { className: string }) {
	const [value, hold] = useHeld(given);
	const [text, setText] = useState<string>();
	const setting = useSetting();
	const input = useRef<HTMLInputElement>(null);
	const area = useRef<HTMLTextAreaElement>(null);
	const left = useRef(false);
	useLayoutEffect(() => {
		if (focus) (input.current ?? area.current)?.focus({ preventScroll: true });
	}, [focus]);
	const error = text === undefined ? undefined : wrong?.(text.trim());
	const failed = error !== undefined || (bad ?? setting.wrong);
	const field = {
		"aria-label": label ?? setting.label,
		"aria-invalid": failed,
		placeholder,
		value:
			text !== undefined && (!live || text.trim() === value) ? text : value,
		spellCheck: !mono,
		onChange: ({
			target,
		}: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
			setText(target.value);
			if (live) onSave(target.value.trim());
		},
		onBlur: () => {
			if (left.current) {
				left.current = false;
				setText(undefined);
				return;
			}
			if (error) return;
			const next = text?.trim();
			if (next !== undefined && next !== value) hold(next, () => onSave(next));
			setText(undefined);
		},
		onKeyDown: (
			event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>,
		) => {
			if (event.nativeEvent.isComposing) return;
			if (event.key === "Escape" && !live && text !== undefined) {
				event.stopPropagation();
				left.current = true;
				event.currentTarget.blur();
				return;
			}
			if (event.key !== "Enter") return;
			if (live && !long) {
				setText(undefined);
				return;
			}
			event.preventDefault();
			event.currentTarget.blur();
		},
		className: `${CONTROL} ${unit ? "pl-7! tabular-nums" : ""} ${long ? LONG : ""} ${mono ? "font-mono [word-spacing:0]" : ""} ${failed ? "outline-2! outline-failed!" : ""} ${className}`,
	};
	return (
		<span className="relative block min-w-0">
			{unit && (
				<span className="pointer-events-none absolute top-0 left-3 flex h-11 items-center text-body text-ink-2 @min-[900px]/app:h-9">
					{unit}
				</span>
			)}
			{long ? (
				<textarea ref={area} {...field} />
			) : (
				<input
					ref={input}
					type={secret ? "password" : "text"}
					inputMode={unit ? "decimal" : undefined}
					{...field}
				/>
			)}
			{error && (
				<span className="mt-1 block text-failed-ink text-small" role="status">
					{error}
				</span>
			)}
		</span>
	);
}

/** A field for one text. */
export function TextBox({ strong, ...box }: TextBoxProps) {
	return <Box {...box} className={strong ? "font-semibold" : ""} />;
}

/** A secret, with a button that shows it. */
export function Password({
	value,
	onChange,
}: {
	value: string;
	onChange: (value: string) => void;
}) {
	const [shown, setShown] = useState(false);
	return (
		<span className="relative block">
			<Box
				live
				secret={!shown}
				value={value}
				onSave={onChange}
				className="pr-11!"
			/>
			<span className="absolute top-0 right-0">
				<IconButton
					icon={shown ? "EyeOff" : "Eye"}
					label={shown ? "Hide the password" : "Show the password"}
					onAct={() => setShown(!shown)}
				/>
			</span>
		</span>
	);
}

/** A code of a few digits that the person got elsewhere, one box for each. */
export function OneTimeCode({
	label,
	length,
	value,
	wrong,
	onChange,
}: {
	label: string;
	length: number;
	value: string;
	wrong?: boolean;
	onChange: (value: string) => void;
}) {
	const [focused, setFocused] = useState(false);
	return (
		<span className="relative block w-fit max-w-full">
			<span aria-hidden className="flex gap-2">
				{Array.from({ length }, (_, index) => (
					<span
						key={index}
						className={`flex h-13 w-11 min-w-0 items-center justify-center rounded-xl bg-surface font-semibold text-ink text-lead tabular-nums ${wrong ? "outline-2 outline-failed" : focused && index === Math.min(value.length, length - 1) ? "outline-2 outline-ink-3" : ""}`}
					>
						{value[index]}
					</span>
				))}
			</span>
			<input
				aria-label={label}
				aria-invalid={wrong}
				inputMode="numeric"
				autoComplete="one-time-code"
				value={value}
				onFocus={() => setFocused(true)}
				onBlur={() => setFocused(false)}
				onChange={(event) =>
					onChange(event.target.value.replace(/\D/g, "").slice(0, length))
				}
				className="absolute inset-0 cursor-text opacity-0"
			/>
		</span>
	);
}

/** One file that the person chooses or drops. */
export function FileField({
	label,
	limit,
	file,
	onFile,
	onRemove,
}: {
	label: string;
	/** What can be chosen, in words. */
	limit: string;
	file?: FileItem;
	onFile: (file: PickedFile) => void;
	onRemove: () => void;
}) {
	const [over, setOver] = useState(false);
	const input = useRef<HTMLInputElement>(null);
	const take = (one: File | undefined) => one && onFile(attachedFrom(one));
	if (file)
		return (
			<div className="rounded-xl bg-surface">
				<FileLine file={file} onRemove={onRemove} />
			</div>
		);
	return (
		<>
			<button
				type="button"
				onClick={() => input.current?.click()}
				{...fileDrop(setOver, (files) => take(files[0]))}
				className={`relative flex w-full flex-col items-center gap-1 rounded-xl bg-surface px-4 py-6 text-body transition-colors hover:bg-pressed ${over ? "bg-pressed outline-2 outline-ink" : ""}`}
			>
				<span className="sr-only">{label}. </span>
				<span className="mb-1 text-ink-2">
					<Icon name="Upload" size="large" />
				</span>
				<span className="font-semibold text-ink">
					{over ? "Drop it here" : "Choose a file, or drop it here"}
				</span>
				<span className="text-ink-2 text-small">{limit}</span>
			</button>
			<input
				ref={input}
				type="file"
				aria-label={label}
				hidden
				onChange={(event) => take(chosenFiles(event)[0])}
			/>
		</>
	);
}

/** The name of one file in a box, and a button that chooses another. */
export function FileBox({
	label,
	name,
	onFile,
}: {
	label: string;
	/** The file that is there now. */
	name?: string;
	/** The name of the new file shows while a promise that it returns is open, and goes back if it fails. */
	onFile: (file: PickedFile) => unknown;
}) {
	const [now, hold] = useHeld(name);
	const input = useRef<HTMLInputElement>(null);
	return (
		<>
			<ActBox
				act={{
					icon: "FileUp",
					label: now ? "Replace" : "Choose file",
					onAct: () => input.current?.click(),
				}}
			>
				<span className={`block truncate ${now ? "" : "text-ink-3"}`}>
					{now ?? "No file yet"}
				</span>
			</ActBox>
			<input
				ref={input}
				type="file"
				aria-label={label}
				hidden
				onChange={(event) => {
					const [one] = chosenFiles(event);
					if (one) hold(one.name, () => onFile(attachedFrom(one)));
				}}
			/>
		</>
	);
}

/** A word that something is marked with. */
export function Label({
	text,
	onRemove,
}: {
	text: string;
	onRemove?: () => void;
}) {
	return (
		<span
			className={`inline-flex h-9 max-w-full items-center rounded-lg bg-surface text-ink text-small @min-[900px]/app:h-7 ${onRemove ? "pl-2.5" : "px-2.5"}`}
		>
			<span className="truncate">{text}</span>
			{onRemove && (
				<button
					type="button"
					aria-label={`Remove ${text}`}
					onClick={onRemove}
					className="reach relative flex h-full w-8 shrink-0 items-center justify-center rounded-lg text-ink-2 *:size-3.5! hover:bg-pressed hover:text-ink"
				>
					<Icon name="X" line="strong" />
				</button>
			)}
		</span>
	);
}
