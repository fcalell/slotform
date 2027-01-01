import type { PickedFile } from "@slotform/ui-core/descriptors";
import { isComposing } from "@ui-sdk/core";
import {
	createFileInputController,
	FileInput,
	FileInputDropzone,
	FileInputTrigger,
} from "@ui-sdk/react/file-input";
import { OTPInput, OTPInputSlot } from "@ui-sdk/react/otp-input";
import {
	PasswordInput,
	PasswordInputControl,
	PasswordInputToggle,
} from "@ui-sdk/react/password-input";
import {
	type ChangeEvent,
	type KeyboardEvent,
	use,
	useId,
	useRef,
	useState,
} from "react";
import { useHeld } from "../../lib/act.ts";
import { takeFiles } from "../../lib/drop.ts";
import { UiLocale } from "../../lib/locale.ts";
import { iconButton } from "../button/press.tsx";
import { ActBox } from "../copy/index.tsx";
import { type FileItem, FileLine } from "../files/index.tsx";
import { Icon } from "../icon/index.tsx";
import { useSetting } from "../setting/index.tsx";

const CONTROL =
	"min-h-(--control-height) w-full rounded-xl bg-surface px-3 text-body text-ink placeholder:text-ink-3 forced-colors:border";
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

function focusField(field: HTMLInputElement | HTMLTextAreaElement | null) {
	field?.focus({ preventScroll: true });
}

/** A field for one text. */
export function TextBox({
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
	strong,
	onSave,
}: TextBoxProps) {
	const [value, hold] = useHeld(given);
	const [text, setText] = useState<string>();
	const setting = useSetting();
	const left = useRef(false);
	const errorId = useId();
	const normalize = (raw: string) => (secret ? raw : raw.trim());
	const next = text === undefined ? undefined : normalize(text);
	const error = next === undefined ? undefined : wrong?.(next);
	const failed = error !== undefined || (bad ?? setting.wrong);
	const field = {
		ref: focus ? focusField : undefined,
		"aria-label": label,
		"aria-describedby": error ? errorId : undefined,
		"aria-invalid": failed,
		placeholder,
		value: text !== undefined && (!live || next === value) ? text : value,
		spellCheck: !mono,
		onChange: ({
			target,
		}: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
			setText(target.value);
			if (live) onSave(normalize(target.value));
		},
		onBlur: () => {
			if (left.current) {
				left.current = false;
				setText(undefined);
				return;
			}
			if (error) return;
			if (next !== undefined && next !== value) hold(next, () => onSave(next));
			setText(undefined);
		},
		onKeyDown: (
			event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>,
		) => {
			if (event.defaultPrevented || isComposing(event)) return;
			if (event.key === "Escape" && !live && text !== undefined) {
				event.stopPropagation();
				left.current = true;
				event.currentTarget.blur();
				return;
			}
			if (event.key !== "Enter" || long) return;
			if (live) {
				setText(undefined);
				return;
			}
			event.preventDefault();
			event.currentTarget.blur();
		},
		className: `${CONTROL} ${unit ? "pl-7! tabular-nums" : ""} ${long ? LONG : ""} ${mono ? "font-mono [word-spacing:0]" : ""} ${failed ? "outline-2! outline-failed!" : ""} ${strong ? "font-semibold" : ""}`,
	};
	return (
		<span className="relative block min-w-0">
			{unit && (
				<span className="pointer-events-none absolute top-0 left-3 flex h-(--control-height) items-center text-body text-ink-2">
					{unit}
				</span>
			)}
			{long ? (
				<textarea {...field} />
			) : (
				<input
					type={secret ? "password" : "text"}
					inputMode={unit ? "decimal" : undefined}
					{...field}
				/>
			)}
			{error && (
				<span
					id={errorId}
					className="mt-1 block text-failed-ink text-small"
					role="status"
				>
					{error}
				</span>
			)}
		</span>
	);
}

/** A secret, with a button that shows it. */
export function Password({
	value,
	onChange,
}: {
	value: string;
	onChange: (value: string) => void;
}) {
	const { labels } = use(UiLocale);
	const setting = useSetting();
	return (
		<PasswordInput
			value={value}
			onValueChange={(raw) => onChange(raw)}
			className="relative block"
		>
			{({ visible }) => {
				const label = visible ? labels.hidePassword : labels.showPassword;
				return (
					<>
						<PasswordInputControl
							aria-label={setting.label ? undefined : labels.password}
							className={`${CONTROL} pr-11! ${setting.wrong ? "outline-2! outline-failed!" : ""}`}
						/>
						<span className="absolute top-0 right-0">
							<PasswordInputToggle
								{...iconButton(visible ? "EyeOff" : "Eye", "field")}
								aria-label={label}
								title={label}
							/>
						</span>
					</>
				);
			}}
		</PasswordInput>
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
	const setting = useSetting();
	const failed = wrong ?? setting.wrong;
	return (
		<OTPInput
			aria-label={label}
			aria-invalid={failed}
			maxLength={length}
			value={value}
			onValueChange={(code) => onChange(code)}
			className="flex w-fit max-w-full gap-2"
		>
			{Array.from({ length }, (_, index) => (
				<OTPInputSlot
					key={index}
					index={index}
					className={`flex h-13 w-11 min-w-0 items-center justify-center rounded-xl bg-surface font-semibold text-ink text-lead tabular-nums ${failed ? "outline-2 outline-failed" : "data-active:outline-2 data-active:outline-ink-3"}`}
				/>
			))}
		</OTPInput>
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
	const { labels } = use(UiLocale);
	const setting = useSetting();
	if (file)
		return (
			<div className="rounded-xl bg-surface">
				<FileLine file={file} onRemove={onRemove} />
			</div>
		);
	return (
		<FileInput
			onValueChange={takeFiles(([one]) => {
				if (one) onFile(one);
			})}
		>
			<FileInputDropzone>
				{({ dragging: over }) => (
					<FileInputTrigger
						className={`relative flex w-full flex-col items-center gap-1 rounded-xl bg-surface px-4 py-6 text-body transition-colors hover:bg-pressed ${over ? "bg-pressed outline-2 outline-ink" : ""}`}
					>
						{label !== setting.label && (
							<span className="sr-only">{label}. </span>
						)}
						<span className="mb-1 text-ink-2">
							<Icon name="Upload" size="large" />
						</span>
						<span className="font-semibold text-ink">
							{over ? labels.dropItHere : labels.chooseOrDrop}
						</span>
						<span className="text-ink-2 text-small">{limit}</span>
					</FileInputTrigger>
				)}
			</FileInputDropzone>
		</FileInput>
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
	const { labels } = use(UiLocale);
	const [now, hold] = useHeld(name);
	const [chooser] = useState(createFileInputController);
	return (
		<FileInput
			controller={chooser}
			role="group"
			aria-label={label}
			onValueChange={takeFiles(([one]) => {
				if (one) hold(one.name, () => onFile(one));
			})}
		>
			<ActBox
				act={{
					icon: "FileUp",
					label: now ? labels.replace : labels.chooseFile,
					onAct: () => {
						chooser.open();
					},
				}}
			>
				<span className={`block truncate ${now ? "" : "text-ink-3"}`}>
					{now ?? labels.noFile}
				</span>
			</ActBox>
		</FileInput>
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
	const { labels } = use(UiLocale);
	return (
		<span
			className={`inline-flex h-9 max-w-full items-center rounded-lg bg-surface text-ink text-small @min-[900px]/app:h-7 ${onRemove ? "pl-2.5" : "px-2.5"}`}
		>
			<span className="truncate">{text}</span>
			{onRemove && (
				<button
					type="button"
					aria-label={labels.remove(text)}
					onClick={onRemove}
					className="reach relative flex h-full w-8 shrink-0 items-center justify-center rounded-lg text-ink-2 *:size-3.5! hover:bg-pressed hover:text-ink"
				>
					<Icon name="X" line="strong" />
				</button>
			)}
		</span>
	);
}
