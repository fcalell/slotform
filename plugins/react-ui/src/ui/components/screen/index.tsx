import { type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import { Icon, type Leading } from "../icon/index.tsx";
import { Stone } from "../stone/index.tsx";

const DRAWN_FOR = "calc(100vw / 60)";

/** A screen on a wall, such as a TV: dark, read from far away, and as large as the screen is. It holds one of the parts below. */
export function Screen({ children }: { children: ReactNode }) {
	useLayoutEffect(() => {
		const { style } = document.documentElement;
		const before = style.fontSize;
		style.fontSize = DRAWN_FOR;
		return () => {
			style.fontSize = before;
		};
	}, []);
	return (
		<div
			data-look="tv"
			className="dark fixed inset-0 overflow-hidden bg-page px-14 pt-10 pb-7 font-sans text-ink antialiased"
		>
			{children}
		</div>
	);
}

const STEP = 0.6;
const WAYS: Record<string, number> = {
	ArrowDown: STEP,
	ArrowUp: -STEP,
	PageDown: STEP,
	PageUp: -STEP,
};

/** What the person put on the screen. Nobody can press anything in it. What has no room is reached with the arrows of the remote control. */
export function ScreenPage({
	title,
	clock,
	foot,
	call,
	aside,
	children,
}: {
	title: string;
	/** The time now, in words. */
	clock: string;
	foot: string;
	/** That the app waits for the person. What it waits for is not said on a screen that others see. */
	call?: string;
	/** The content stands in two columns. */
	aside?: boolean;
	children: ReactNode;
}) {
	const page = useRef<HTMLDivElement>(null);
	useEffect(() => {
		const onKey = ({ key }: KeyboardEvent) => {
			const way = WAYS[key];
			if (way && page.current)
				page.current.scrollBy({
					top: way * page.current.clientHeight,
					behavior: "smooth",
				});
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, []);
	return (
		<div inert className="flex h-full flex-col">
			<header className="relative z-10 flex items-baseline justify-between gap-8 after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-9 after:bg-linear-to-b after:from-page">
				<h1 className="truncate font-semibold text-title">{title}</h1>
				<span className="shrink-0 text-ink-2 text-lead tabular-nums">
					{clock}
				</span>
			</header>
			<div
				ref={page}
				className="[scrollbar-width:none] -mx-3.5 min-h-0 flex-1 overflow-y-auto px-3.5 pt-9 pb-9"
			>
				{aside ? (
					<div className="-mb-9 columns-2 gap-14 *:mb-9 [&_:is(h2,h3,h4)]:break-after-avoid [&_:is(p,li,a,dl,section[aria-label],section:has(table))]:break-inside-avoid">
						{children}
					</div>
				) : (
					<div className="grid gap-9">{children}</div>
				)}
			</div>
			<footer className="relative flex h-11 shrink-0 before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-9 before:bg-linear-to-t before:from-page items-center justify-between gap-8 text-ink-3 text-small">
				<span className="truncate">{foot}</span>
				{call && <Call text={call} />}
			</footer>
		</div>
	);
}

function Call({ text }: { text: string }) {
	return (
		<span className="flex h-11 shrink-0 items-center gap-3 rounded-xl bg-surface px-4 font-semibold text-body text-ink">
			<Stone />
			{text}
		</span>
	);
}

/** What a screen shows while nothing is put on it: the time. */
export function ScreenClock({
	clock,
	day,
	mark,
	foot,
	call,
	children,
}: {
	clock: string;
	day: string;
	/** The mark of the app, before `foot`. */
	mark: ReactNode;
	foot: string;
	call?: string;
	/** A few rows beside the time, such as the weather. */
	children?: ReactNode;
}) {
	return (
		<div className="flex h-full flex-col justify-between">
			<div className="flex flex-1 items-center justify-between gap-16">
				<div>
					<p className="font-semibold text-[8.5rem] text-ink leading-none tracking-[-0.04em] tabular-nums">
						{clock}
					</p>
					<p className="mt-3 pl-1.5 text-ink-2 text-lead">{day}</p>
				</div>
				{children && <div className="w-76">{children}</div>}
			</div>
			<div className="flex h-11 items-center justify-between gap-8">
				<p className="flex items-center gap-3 text-ink-3 text-small">
					<span className="flex size-5">{mark}</span>
					{foot}
				</p>
				{call && <Call text={call} />}
			</div>
		</div>
	);
}

/** One thing that the screen says of itself, such as that it waits for approval. */
export function ScreenNote({
	icon,
	title,
	line,
	children,
}: {
	icon: Leading;
	title: string;
	line: string;
	children?: ReactNode;
}) {
	return (
		<div className="mx-auto flex h-full max-w-140 flex-col justify-center">
			<span className="mb-5 flex size-8 text-ink-2 *:size-full!">
				{typeof icon === "string" ? <Icon name={icon} /> : icon}
			</span>
			<h1 className="font-semibold text-title">{title}</h1>
			<p className="mt-2 text-pretty text-heading text-ink-2">{line}</p>
			{children && <div className="mt-7">{children}</div>}
		</div>
	);
}

/** One line to type and a button, large enough for a remote control. */
export function ScreenField({
	label,
	act,
	onSend,
}: {
	label: string;
	act: string;
	onSend: (text: string) => void;
}) {
	return (
		<form
			onSubmit={(event) => {
				event.preventDefault();
				const field = event.currentTarget.elements.namedItem("text");
				if (!(field instanceof HTMLInputElement)) return;
				const text = field.value.trim();
				if (text) onSend(text);
				else field.focus();
			}}
			className="grid gap-y-5 text-body"
		>
			<label className="grid gap-1.5 text-ink-2 text-small">
				{label}
				<input
					name="text"
					autoComplete="off"
					autoCapitalize="off"
					spellCheck={false}
					className="h-13 w-full rounded-xl bg-surface px-4 text-heading text-ink outline-offset-3 focus:outline-3 focus:outline-ink"
				/>
			</label>
			<button
				type="submit"
				className="h-13 w-44 rounded-xl bg-act font-semibold text-body text-on-act outline-offset-3 focus:outline-3 focus:outline-ink"
			>
				{act}
			</button>
		</form>
	);
}
