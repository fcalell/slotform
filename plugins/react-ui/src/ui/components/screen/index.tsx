import { type ReactNode, useLayoutEffect, useRef } from "react";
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

const FITS = [1, 0.92, 0.85, 0.78, 0.7];
const THIRD = 1.25;

function fit(columns: HTMLElement) {
	for (const zoom of FITS) {
		columns.style.zoom = String(zoom);
		if (columns.scrollWidth < columns.clientWidth * THIRD) return;
	}
}

function TwoColumns({ children }: { children: ReactNode }) {
	const columns = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		const element = columns.current;
		if (!element) return;
		const observer = new ResizeObserver(() => fit(element));
		for (const one of [element, ...element.children]) observer.observe(one);
		return () => observer.disconnect();
	});
	return (
		<div
			ref={columns}
			className="-mb-9 h-full columns-2 gap-14 *:mb-9 [&_:is(h2,h3,h4)]:break-after-avoid [&_:is(p,li,a,dl,section[aria-label],section:has(table))]:break-inside-avoid"
		>
			{children}
		</div>
	);
}

/** What the person put on the screen. Nobody can press anything in it. */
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
	/** The content stands in two columns, and gets a little smaller where it has no room. */
	aside?: boolean;
	children: ReactNode;
}) {
	return (
		<div inert className="flex h-full flex-col">
			<header className="flex items-baseline justify-between gap-8">
				<h1 className="truncate font-semibold text-title">{title}</h1>
				<span className="shrink-0 text-ink-2 text-lead tabular-nums">
					{clock}
				</span>
			</header>
			<div className="-mx-3.5 min-h-0 flex-1 overflow-hidden px-3.5 pt-9">
				{aside ? (
					<TwoColumns>{children}</TwoColumns>
				) : (
					<div className="grid gap-9">{children}</div>
				)}
			</div>
			<footer className="flex h-11 shrink-0 items-center justify-between gap-8 text-ink-3 text-small">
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
