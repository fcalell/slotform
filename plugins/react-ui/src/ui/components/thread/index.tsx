import { type ReactNode, use, useCallback, useRef, useState } from "react";
import { UiLocale } from "../../lib/locale.ts";
import { Button, ButtonText } from "../button/index.tsx";
import { FileButton, Pictures, type SentFile } from "../files/index.tsx";
import { Icon, type Leading } from "../icon/index.tsx";
import { Note } from "../row/index.tsx";

/** Where a conversation is read: at its end, or with one message at the top, `offset` pixels of it out of view. */
export type Reading = "latest" | { key: string; offset: number };

const FAR = 160;
const MOVES = ["wheel", "touchmove", "pointerdown", "keydown"] as const;

function ToLatest({ onClick }: { onClick: () => void }) {
	const { labels } = use(UiLocale);
	return (
		<button
			type="button"
			aria-label={labels.jumpToLatest}
			title={labels.jumpToLatest}
			onClick={onClick}
			className="enter absolute bottom-full left-1/2 z-10 -ml-5.5 flex size-11 items-center justify-center rounded-full bg-page text-ink shadow-(--overlay)"
		>
			<Icon name="ArrowDown" />
		</button>
	);
}

/** Keeps a conversation where the person reads it. It follows the end while the person is there, and shows the way back when they are not. Give what it returns to the `Pane` around the `Thread`. */
export function useReading({
	reading,
	onReading,
}: {
	/** Where it was read last, as `onReading` said it. */
	reading?: Reading;
	onReading?: (reading: Reading) => void;
}): {
	scroller: (box: HTMLDivElement | null) => (() => void) | undefined;
	onScroll: () => void;
	over: ReactNode;
	toLatest: () => void;
} {
	const box = useRef<HTMLDivElement>(null);
	const opening = useRef(reading === "latest" ? undefined : reading);
	const atEnd = useRef(opening.current === undefined);
	const [behind, setBehind] = useState(false);
	const toEnd = (behavior: ScrollBehavior) => {
		opening.current = undefined;
		atEnd.current = true;
		box.current?.scrollTo({ top: box.current.scrollHeight, behavior });
	};
	const scroller = useCallback((element: HTMLDivElement | null) => {
		box.current = element;
		if (!element) return;
		const settle = () => {
			const place = opening.current;
			if (place) {
				const message = element.querySelector(
					`[data-message="${CSS.escape(place.key)}"]`,
				);
				if (!message) return;
				element.scrollTop +=
					message.getBoundingClientRect().top -
					element.getBoundingClientRect().top +
					place.offset;
				setBehind(
					element.scrollHeight - element.scrollTop - element.clientHeight > FAR,
				);
				return;
			}
			if (atEnd.current) element.scrollTop = element.scrollHeight;
		};
		settle();
		const observer = new ResizeObserver(settle);
		observer.observe(element);
		for (const child of element.children) observer.observe(child);
		const moved = () => {
			opening.current = undefined;
		};
		for (const act of MOVES)
			element.addEventListener(act, moved, { passive: true });
		return () => {
			observer.disconnect();
			for (const act of MOVES) element.removeEventListener(act, moved);
		};
	}, []);
	return {
		scroller,
		onScroll: () => {
			const element = box.current;
			if (!element || opening.current) return;
			const left =
				element.scrollHeight - element.scrollTop - element.clientHeight;
			atEnd.current = left <= 1;
			setBehind(left > FAR);
			if (!onReading) return;
			if (atEnd.current) return onReading("latest");
			const rows =
				element.querySelector("[data-message]")?.parentElement?.children;
			if (!rows) return;
			const top = element.getBoundingClientRect().top;
			let start = 0;
			let end = rows.length;
			let visible: Reading | undefined;
			while (start < end) {
				const middle = Math.floor((start + end) / 2);
				const row = rows[middle];
				const key = row?.getAttribute("data-message");
				if (!row || key == null) {
					end = middle;
					continue;
				}
				const bounds = row.getBoundingClientRect();
				if (bounds.bottom <= top) start = middle + 1;
				else {
					end = middle;
					visible = { key, offset: top - bounds.top };
				}
			}
			if (visible) onReading(visible);
		},
		over: behind && <ToLatest onClick={() => toEnd("smooth")} />,
		toLatest: () => toEnd("instant"),
	};
}

export interface ThreadProps<T> {
	/** The messages, the oldest first. */
	items: readonly T[];
	keyOf: (item: T) => string;
	/** One message: a `Said`, a `Reply`, a `Day`, or a row. */
	children: (item: T, index: number) => ReactNode;
	/** What stands after the last message, such as the work that runs now. */
	end?: ReactNode;
}

/** The messages of a conversation. Those that are out of view cost nothing to draw. */
export function Thread<T>({ items, keyOf, children, end }: ThreadProps<T>) {
	const { labels } = use(UiLocale);
	return (
		<div
			role="log"
			aria-label={labels.messages}
			className="grid grid-cols-1 gap-(--message-gap)"
		>
			{items.map((item, index) => (
				<div
					key={keyOf(item)}
					data-message={keyOf(item)}
					className="-mx-(--frame-extent) px-(--frame-extent) [contain-intrinsic-size:auto_6rem] [content-visibility:auto]"
				>
					{children(item, index)}
				</div>
			))}
			{end}
		</div>
	);
}

/** A day or an hour, between two messages. */
export function Day({ text, first }: { text: string; first?: boolean }) {
	return (
		<p
			className={`text-center text-ink-3 text-small ${first ? "pt-0.5" : "pt-3"}`}
		>
			{text}
		</p>
	);
}

export interface SaidProps {
	text: string;
	files?: readonly SentFile[];
	/** What it was said about. */
	about?: string;
	/** A few words under it, such as where it was said. */
	under?: string;
	/** The person is still speaking, and the words may change. */
	live?: boolean;
	/** It was not sent, or the answer to the send was lost. */
	state?: "failed" | "unknown";
	/** Sends it again, or puts its text back in the field. */
	onAgain?: () => unknown;
}

/** What the person wrote. */
export function Said({
	text,
	files = [],
	about,
	under,
	live,
	state,
	onAgain,
}: SaidProps) {
	const { labels } = use(UiLocale);
	const pictures = files.filter(({ src }) => src !== undefined);
	const others = files.filter(({ src }) => src === undefined);
	return (
		<div className="ml-auto grid w-fit max-w-[85%] justify-items-end gap-1.5">
			{pictures.length > 0 && <Pictures files={pictures} />}
			{others.map((file) => (
				<FileButton key={file.id} file={file} />
			))}
			{about && (
				<p className="px-1 text-ink-3 text-small">{labels.about(about)}</p>
			)}
			{text && (
				<p
					className={`whitespace-pre-line rounded-2xl bg-surface px-4 py-2.5 text-body [overflow-wrap:anywhere] ${live ? "text-ink-2" : "text-ink"}`}
				>
					{text}
				</p>
			)}
			{under && <p className="px-1 text-ink-3 text-small">{under}</p>}
			{state && (
				<p className="flex items-center gap-2 text-ink-2 text-small">
					{state === "failed" ? (
						<Icon name="TriangleAlert" tone="failed" size="small" />
					) : (
						<Icon name="CircleHelp" size="small" />
					)}
					<span
						className={
							state === "failed" ? "font-semibold text-failed-ink" : ""
						}
					>
						{state === "failed" ? labels.notSent : labels.sendUnknown}
					</span>
					{onAgain && (
						<ButtonText
							label={state === "failed" ? labels.tryAgain : labels.writeItAgain}
							onAct={onAgain}
						/>
					)}
				</p>
			)}
		</div>
	);
}

/** What an assistant said aloud. */
export function Aloud({
	text,
	heard,
	beside,
}: {
	text: string;
	/** How many characters the person heard before they cut it off. Without it they heard all of it. */
	heard?: number;
	/** The written answer stands under it, which says more. */
	beside?: boolean;
}) {
	const { labels } = use(UiLocale);
	const cut = heard !== undefined && heard < text.length;
	const words = cut ? (
		<>
			{text.slice(0, heard)}
			<span className="text-ink-3">{text.slice(heard)}</span>
		</>
	) : (
		text
	);
	return (
		<div>
			{beside ? (
				<p className="flex gap-1.5 text-ink-2 text-small">
					<span className="mt-0.5 shrink-0">
						<Icon name="Volume2" size="small" />
					</span>
					<span className="sr-only">{labels.saidAloud}</span>
					<span>{words}</span>
				</p>
			) : (
				<p className="text-ink">{words}</p>
			)}
			{cut && <p className="text-ink-3 text-small">{labels.interrupted}</p>}
		</div>
	);
}

/** What an assistant answered: text, rows, tables, and what the person can do with them. */
export function Reply({
	icon,
	by,
	answers,
	children,
}: {
	/** The mark of who answers. */
	icon: Leading;
	/** Its name, where more than one can answer. */
	by?: string;
	/** What it answers and when that was asked, for an answer that comes after other messages. */
	answers?: { text: string; at: string };
	children: ReactNode;
}) {
	const { labels } = use(UiLocale);
	return (
		<Note icon={icon} title={answers ? undefined : by}>
			<div className="frame-flow grid grid-cols-1 gap-3">
				{answers && (
					<p className="-mb-2.5 flex min-w-0 gap-1 text-ink-3 text-small">
						<span className="truncate">{labels.answers(answers.text)}</span>
						<span className="shrink-0 tabular-nums">{answers.at}</span>
					</p>
				)}
				{answers && by && <p className="-mb-3 font-semibold text-ink">{by}</p>}
				{children}
			</div>
		</Note>
	);
}

/** Two or three short answers to a question, side by side. */
export function Answers({
	answers,
	onAnswer,
}: {
	answers: readonly string[];
	onAnswer: (answer: string) => unknown;
}) {
	return (
		<div className="grid auto-cols-fr grid-flow-col gap-2">
			{answers.map((answer) => (
				<Button key={answer} label={answer} onAct={() => onAnswer(answer)} />
			))}
		</div>
	);
}
