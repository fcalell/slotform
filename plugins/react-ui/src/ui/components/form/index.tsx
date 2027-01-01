import { type ReactNode, use, useId, useRef, useState } from "react";
import { useHeld, useOneAct } from "../../lib/act.ts";
import { UiLocale } from "../../lib/locale.ts";
import { Off } from "../../lib/off.tsx";
import { Actions, Button, ButtonIcon } from "../button/index.tsx";
import { TextBox, type TextBoxProps } from "../field/index.tsx";
import { Icon, type Leading, leadingOf } from "../icon/index.tsx";
import { Pick, PickOne, turned } from "../pick/index.tsx";
import { ControlRow, Row, type RowProps, Slot } from "../row/index.tsx";
import { Segments } from "../segments/index.tsx";
import { Form, Setting, useSetting } from "../setting/index.tsx";

type Written = Pick<
	TextBoxProps,
	"placeholder" | "value" | "mono" | "secret" | "unit" | "focus"
>;

/** A label with a text field. */
export function TextSetting({
	label,
	hint,
	wrong,
	onChange,
	...box
}: Written & {
	label: string;
	hint?: string;
	wrong?: string;
	onChange: (value: string) => void;
}) {
	return (
		<Setting label={label} hint={hint} wrong={wrong}>
			<TextBox live {...box} onSave={onChange} />
		</Setting>
	);
}

/** Two fields with a word between them, such as a start and an end. */
export function Between({
	word,
	children: [from, to],
}: {
	word?: string;
	children: [ReactNode, ReactNode];
}) {
	const { labels } = use(UiLocale);
	return (
		<div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-2">
			{from}
			<span className="flex h-11 items-center text-body text-ink-2 @min-[900px]/app:h-9">
				{word ?? labels.to}
			</span>
			{to}
		</div>
	);
}

/** One of a few words, and how it is heard. */
export interface Choosing {
	options: readonly string[];
	value?: string;
	/** The new word shows while a promise that it returns is open, and goes back if it fails. */
	onChange: (value: string) => unknown;
}

const SIDE_BY_SIDE = 4;
const ROOM = 34;
const EDGES = 3.5;

/** One of a few words: side by side where they fit, or in a list. */
export function OneOf({
	label,
	options,
	value,
	onChange,
}: Choosing & {
	/** Inside a `Setting` its label is taken. */
	label?: string;
}) {
	const setting = useSetting();
	const name = label ?? setting.label;
	const short =
		options.length > 1 &&
		options.length <= SIDE_BY_SIDE &&
		options.join("").length + options.length * EDGES <= ROOM;
	if (!short)
		return (
			<PickOne
				label={name}
				options={options}
				value={value}
				onChange={onChange}
			/>
		);
	return (
		<Segments
			label={name}
			options={options.map((one) => ({ value: one, label: one }))}
			value={value ?? ""}
			onChange={onChange}
		/>
	);
}

/** A label with one of a few words. */
export function SelectSetting({
	label,
	hint,
	...choosing
}: Choosing & { label: string; hint?: string }) {
	return (
		<Setting label={label} hint={hint}>
			<OneOf {...choosing} />
		</Setting>
	);
}

/** A label with any number of a few words. */
export function SelectSettingMulti({
	label,
	hint,
	options,
	values,
	onChange,
}: {
	label: string;
	hint?: string;
	options: readonly string[];
	values: readonly string[];
	/** The new words show while a promise that it returns is open, and goes back if it fails. */
	onChange: (values: string[]) => unknown;
}) {
	const { labels } = use(UiLocale);
	const [now, hold] = useHeld(values);
	return (
		<Setting label={label} hint={hint}>
			<Pick
				many
				label={label}
				groups={
					options.length === 0
						? []
						: [{ options: options.map((one) => ({ id: one, title: one })) }]
				}
				chosen={now}
				value={now.join(", ") || undefined}
				empty={labels.none}
				onPick={(one) => {
					const next = turned(options, now, one);
					hold(next, () => onChange(next));
				}}
			/>
		</Setting>
	);
}

/** The days of a week, of which any number is on. */
export function Weekdays({
	week,
	days,
	nameOf,
	onChange,
}: {
	/** The seven days as they are drawn, such as "Mo". */
	week: readonly string[];
	/** Those that are on. */
	days: readonly string[];
	/** The whole name of a day. */
	nameOf: (day: string) => string;
	/** The new days show while a promise that it returns is open, and goes back if it fails. */
	onChange: (days: string[]) => unknown;
}) {
	const [now, hold] = useHeld(days);
	return (
		<div className="grid grid-cols-7 gap-1">
			{week.map((day) => {
				const on = now.includes(day);
				return (
					<button
						key={day}
						type="button"
						aria-pressed={on}
						aria-label={nameOf(day)}
						onClick={() => {
							const next = turned(week, now, day);
							hold(next, () => onChange(next));
						}}
						className={`h-11 rounded-xl text-small transition-colors @min-[900px]/app:h-9 ${on ? "bg-act font-semibold text-on-act" : "bg-surface text-ink-2 hover:bg-pressed"}`}
					>
						{day}
					</button>
				);
			})}
		</div>
	);
}

type Texts = {
	values: readonly string[];
	/** Saves a whole list. Another change waits for settlement, but typing stays available. */
	onChange: (values: string[]) => unknown;
};

function useTextList({ values, onChange }: Texts) {
	const [list, hold] = useHeld({ values, pending: false });
	const save = (next: string[]) => {
		if (!list.pending)
			hold({ values: next, pending: true }, () => onChange(next));
	};
	return { ...list, save };
}

type ListField = {
	/** Inside a `Setting` its label is taken. */
	label?: string;
	placeholder?: string;
	mono?: boolean;
};

/** Texts that the person adds and removes, one in a row. */
export function TextList({ values, onChange, ...field }: Texts & ListField) {
	const list = useTextList({ values, onChange });
	return <ListEditor {...field} {...list} />;
}

function ListEditor({
	label,
	placeholder,
	mono,
	values,
	pending,
	save,
}: ListField & ReturnType<typeof useTextList>) {
	const { labels } = use(UiLocale);
	const form = useRef<HTMLFormElement>(null);
	const [text, setText] = useState("");
	const focus = () =>
		form.current?.querySelector("input")?.focus({ preventScroll: true });
	return (
		<div>
			{values.map((value) => (
				<ControlRow key={value} title={value} mono={mono}>
					<Off when={pending}>
						<ButtonIcon
							icon="X"
							label={labels.remove(value)}
							onAct={() => {
								focus();
								save(values.filter((one) => one !== value));
							}}
						/>
					</Off>
				</ControlRow>
			))}
			<form
				ref={form}
				onSubmit={(event) => {
					event.preventDefault();
					if (pending || !text) return;
					focus();
					if (!values.includes(text)) save([...values, text]);
					setText("");
				}}
				className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"
			>
				<TextBox
					live
					label={label}
					placeholder={placeholder}
					mono={mono}
					value={text}
					onSave={setText}
				/>
				<span className="contents @min-[900px]/app:[&_button]:h-9!">
					<Off when={pending || text === ""}>
						<Button narrow submits label={labels.add} onAct={() => {}} />
					</Off>
				</span>
			</form>
		</div>
	);
}

function focusButton(container: HTMLElement | null) {
	if (container && document.activeElement === document.body)
		container.querySelector("button")?.focus({ preventScroll: true });
}

function revealCard(card: HTMLElement | null) {
	card?.scrollIntoView({ block: "nearest" });
	focusButton(card);
}

/** A thing that is edited in the place of its row, with its controls inside. */
export function EditCard({
	icon,
	title,
	onClose,
	children,
}: {
	icon: Leading;
	title: string;
	onClose: () => void;
	children: ReactNode;
}) {
	const id = useId();
	return (
		<section
			ref={revealCard}
			aria-labelledby={id}
			className="enter sf-frame frame-inset row-editor scroll-mt-16 scroll-mb-8 pb-(--card-inset)"
		>
			<button
				type="button"
				aria-expanded
				onClick={onClose}
				className="-mx-2 flex min-h-12 w-[calc(100%+1rem)] items-center gap-3 rounded-xl px-2 text-left text-body text-ink focus-visible:-outline-offset-4"
			>
				<Slot>{leadingOf(icon)}</Slot>
				<span id={id} className="min-w-0 flex-1 truncate font-semibold">
					{title}
				</span>
				<span className="shrink-0 rotate-180 text-ink-2">
					<Icon name="ChevronDown" size="small" line="strong" />
				</span>
			</button>
			<Form>{children}</Form>
		</section>
	);
}

/** The end of a card, under a line. */
export function CardPart({ children }: { children: ReactNode }) {
	return <div className="mt-1 border-pressed border-t pt-3">{children}</div>;
}

/** A sentence at the start of a card. */
export function CardNote({ children }: { children: ReactNode }) {
	return (
		<p className="-mt-1 mb-1 text-pretty text-ink-2 text-small">{children}</p>
	);
}

/** A row that becomes a card in its place, where the person edits what it says. */
export function EditRow({
	icon,
	title,
	line,
	fact,
	weight,
	tell,
	focus = false,
	children,
}: Pick<RowProps, "icon" | "title" | "line" | "fact" | "weight" | "tell"> & {
	/** Open the row when a field inside requests focus. */
	focus?: boolean;
	children: (close: () => void) => ReactNode;
}) {
	const [state, setState] = useState<"initial" | "open" | "closed">(
		focus ? "open" : "initial",
	);
	const [previous, setPrevious] = useState(focus);
	if (focus !== previous) {
		setPrevious(focus);
		if (focus) setState("open");
	}
	const close = () => setState("closed");
	return (
		<div
			ref={state === "closed" ? focusButton : undefined}
			data-row-host
			className="contents"
		>
			{state === "open" ? (
				<EditCard icon={icon} title={title} onClose={close}>
					{children(close)}
				</EditCard>
			) : (
				<Row
					icon={icon}
					title={title}
					line={line}
					weight={weight}
					tell={tell}
					expanded={false}
					fact={
						<>
							{fact}
							<span className="-mr-1">
								<Icon name="ChevronDown" size="small" line="strong" />
							</span>
						</>
					}
					onOpen={() => setState("open")}
				/>
			)}
		</div>
	);
}

/** The controls of a card that are saved together. */
export function EditForm({
	note,
	no: givenNo,
	off,
	onNo,
	onSave,
	children,
}: {
	note?: string;
	/** What the first button says, where it does more than close the card. */
	no?: string;
	/** Nothing can be saved now: nothing was changed, or a field is wrong. */
	off?: boolean;
	onNo: () => void;
	/** While a promise that it returns is open, the button waits. */
	onSave: () => unknown;
	children: ReactNode;
}) {
	const { labels } = use(UiLocale);
	const no = givenNo ?? labels.cancel;
	const saver = useOneAct("toast", { label: labels.save, onAct: onSave });
	const waits = saver.pending !== undefined;
	return (
		<form
			onSubmit={(event) => {
				event.preventDefault();
				if (!off && !waits) saver.press(true);
			}}
		>
			<Form>
				{note && <CardNote>{note}</CardNote>}
				{children}
				<CardPart>
					<Actions>
						<Button label={no} onAct={onNo} />
						<Off when={off === true || waits}>
							<Button submits primary label={labels.save} onAct={() => {}} />
						</Off>
					</Actions>
				</CardPart>
			</Form>
		</form>
	);
}

type TextEdit = Omit<Written, "focus"> &
	Pick<TextBoxProps, "long" | "wrong"> & {
		note?: string;
		/** The callback from when editing began receives the submitted and initial text. The card stays open while saving. */
		onSave: (value: string, initial: string) => unknown;
	};

function EditText({
	title,
	note,
	value: before,
	wrong,
	onSave,
	onClose,
	...box
}: TextEdit & { title: string; onClose: () => void }) {
	const [{ initial, save }] = useState({ initial: before, save: onSave });
	const [value, setValue] = useState(initial);
	const error = value === initial ? undefined : wrong?.(value);
	return (
		<EditForm
			note={note}
			off={value === initial || error !== undefined}
			onNo={onClose}
			onSave={async () => {
				await save(value, initial);
				onClose();
			}}
		>
			<div>
				<TextBox
					live
					focus
					label={title}
					value={value}
					bad={error !== undefined}
					onSave={setValue}
					{...box}
				/>
				{error && (
					<p role="status" className="mt-1 text-failed-ink text-small">
						{error}
					</p>
				)}
			</div>
		</EditForm>
	);
}

/** A row with one text, which is edited in its place. */
export function TextRow({
	icon,
	title,
	value,
	long,
	...edit
}: TextEdit & { icon: Leading; title: string }) {
	const { labels } = use(UiLocale);
	return (
		<EditRow
			icon={icon}
			title={title}
			line={long ? value : undefined}
			fact={
				long && value ? (
					""
				) : (
					<span
						className={`max-w-50 truncate ${edit.mono && value ? "font-mono [word-spacing:0]" : ""}`}
					>
						{value || labels.none}
					</span>
				)
			}
		>
			{(close) => (
				<EditText
					title={title}
					value={value}
					long={long}
					onClose={close}
					{...edit}
				/>
			)}
		</EditRow>
	);
}

/** A row with a few texts, which are added and removed in its place. */
export function ListRow({
	icon,
	title,
	note,
	none,
	placeholder,
	values,
	fact,
	tell,
	children,
	onChange,
}: Pick<RowProps, "icon" | "title" | "tell"> &
	Texts & {
		note: string;
		/** What the row says while there are none. */
		none: string;
		placeholder: string;
		fact?: string;
		/** What stands under the texts. */
		children?: ReactNode;
	}) {
	const { labels } = use(UiLocale);
	const list = useTextList({ values, onChange });
	const now = list.values;
	return (
		<EditRow
			icon={icon}
			title={title}
			line={now.join(", ") || undefined}
			fact={fact ?? (now.length === 0 ? none : "")}
			tell={tell}
		>
			{() => (
				<>
					<CardNote>{note}</CardNote>
					<ListEditor
						mono
						label={labels.addTo(title)}
						placeholder={placeholder}
						{...list}
					/>
					{children}
				</>
			)}
		</EditRow>
	);
}
