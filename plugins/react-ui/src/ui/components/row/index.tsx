import {
	Fragment,
	type MouseEventHandler,
	type ReactNode,
	type Ref,
	useEffect,
	useRef,
	useState,
} from "react";
import { useChoice } from "../../lib/choice.ts";
import { follow } from "../../lib/navigate.ts";
import { Acts } from "../button/index.tsx";
import { Icon, type Leading, leadingOf } from "../icon/index.tsx";

const LINE =
	"-mx-3 flex w-[calc(100%+1.5rem)] gap-3 rounded-xl px-3 text-left text-body transition-colors";

const WEIGHTS = {
	strong: "font-semibold text-ink",
	plain: "text-ink",
	quiet: "text-ink-2",
};

const TELLS = {
	pressing: "font-semibold text-stone-ink",
	good: "text-done-ink",
	bad: "font-semibold text-failed-ink",
};

/** How much a row says: something to do now, a thing to open, or something that can wait. */
export type Weight = keyof typeof WEIGHTS;

/** What a fact means: it presses, it went well, or it went wrong. */
export type Tell = keyof typeof TELLS;

/** The place of an icon at the start of a line, as wide in every row. */
export function Slot({ children }: { children: ReactNode }) {
	return (
		<span className="relative top-px flex h-6 w-4.5 shrink-0 items-center justify-center text-ink-2">
			{children}
		</span>
	);
}

/** Rows under one quiet title. Without a title it is the first group of a page. */
export function Group({
	title,
	note,
	action,
	children,
}: {
	title?: string;
	/** A few words at the end of the title's line. */
	note?: string;
	/** A text button at the end of the title's line. */
	action?: ReactNode;
	children: ReactNode;
}) {
	return (
		<section className={title ? "" : "-mt-2.5 @min-[900px]/app:-mt-2"}>
			{title && (
				<div className="mb-0.5 flex justify-between text-ink-3 text-small">
					<h2>{title}</h2>
					{note && <span>{note}</span>}
					{action && (
						<span className="-my-3 flex @min-[900px]/app:-my-2">{action}</span>
					)}
				</div>
			)}
			{children}
		</section>
	);
}

/** A part of a text: where it starts, and how long it is. */
export interface Place {
	at: number;
	length: number;
}

/** Says which parts of a text a search found, in their order and apart from each other. */
export type Places = (text: string) => readonly Place[];

const lettersOf =
	(find: string): Places =>
	(text) => {
		const at =
			find === "" ? -1 : text.toLowerCase().indexOf(find.toLowerCase());
		return at === -1 ? [] : [{ at, length: find.length }];
	};

function Marked({ text, find }: { text: string; find: string | Places }) {
	const places = (typeof find === "string" ? lettersOf(find) : find)(text);
	const last = places.at(-1);
	if (!last) return text;
	return (
		<>
			{places.map(({ at, length }, index) => {
				const before = places[index - 1];
				return (
					<Fragment key={at}>
						{text.slice(before ? before.at + before.length : 0, at)}
						<mark className="bg-transparent font-semibold text-ink">
							{text.slice(at, at + length)}
						</mark>
					</Fragment>
				);
			})}
			{text.slice(last.at + last.length)}
		</>
	);
}

export interface RowProps {
	icon: Leading;
	title: string;
	/** A `Tag` after the title, which says where the thing belongs. */
	tag?: ReactNode;
	/** One or two lines under the title. */
	line?: string;
	/** What the person searches for. It is marked in the title and the line. A search with rules of its own gives the places it found in a text instead of the words. */
	find?: string | Places;
	/** One fact at the end. A time says what it refers to. */
	fact?: ReactNode;
	weight?: Weight;
	/** What the fact means. */
	tell?: Tell;
	/** The row goes to another page, and shows an arrow at its end. */
	next?: boolean;
	/** What the row opens is on screen. */
	current?: boolean;
	chosen?: boolean;
	/** Whether what a press opens in the place of the row is open. */
	expanded?: boolean;
	/** The page that a press opens. */
	href?: string;
	/** What a press does. A row with neither `href` nor `onOpen` only informs. */
	onOpen?: () => void;
}

function Around({
	href,
	onOpen,
	current,
	chosen,
	expanded,
	className,
	children,
}: Pick<RowProps, "href" | "onOpen" | "current" | "chosen" | "expanded"> & {
	className: string;
	children: ReactNode;
}) {
	if (href === undefined && onOpen === undefined)
		return (
			<div
				aria-current={current ? "true" : undefined}
				className={`${className} ${current === true ? "bg-surface" : ""}`}
			>
				{children}
			</div>
		);
	const look = `${className} ${current || chosen ? "bg-surface" : "hover:bg-surface"}`;
	if (href !== undefined) {
		const go: MouseEventHandler<HTMLAnchorElement> = (event) => {
			onOpen?.();
			follow(event);
		};
		return (
			<a
				href={href}
				aria-current={current ? "true" : undefined}
				onClick={go}
				className={look}
			>
				{children}
			</a>
		);
	}
	return (
		<button
			type="button"
			onClick={onOpen}
			aria-current={current ? true : undefined}
			aria-pressed={chosen}
			aria-expanded={expanded}
			className={look}
		>
			{children}
		</button>
	);
}

function Body({
	icon,
	title,
	tag,
	line,
	find = "",
	fact,
	weight = "plain",
	tell,
	end,
}: Omit<RowProps, "next"> & { end?: ReactNode }) {
	return (
		<>
			<Slot>{leadingOf(icon)}</Slot>
			<span className="flex min-w-0 flex-1 items-start gap-3">
				<span className="min-w-0 flex-1">
					<span className="flex items-center gap-2">
						<span className={`truncate ${WEIGHTS[weight]}`}>
							<Marked text={title} find={find} />
						</span>
						{tag}
					</span>
					{line && (
						<span className="wrap-anywhere line-clamp-2 text-pretty text-ink-2 text-small">
							<Marked text={line} find={find} />
						</span>
					)}
				</span>
				<span
					className={`relative top-px flex h-6 max-w-3/5 shrink-0 items-center gap-1 text-small tabular-nums ${tell ? TELLS[tell] : "text-ink-2"}`}
				>
					{typeof fact === "string" ? (
						<span className="min-w-0 truncate">{fact}</span>
					) : (
						fact
					)}
					{end}
				</span>
			</span>
		</>
	);
}

const ROW = `${LINE} min-h-11 items-start py-2.5 @min-[900px]/app:min-h-10 @min-[900px]/app:py-2`;

/** One thing in a list: an icon, a title and one fact. */
export function Row({ next, ...row }: RowProps) {
	return (
		<Around {...row} className={ROW}>
			<Body
				{...row}
				end={
					next && (
						<span className="-mr-1.5">
							<Icon name="ChevronRight" line="strong" />
						</span>
					)
				}
			/>
		</Around>
	);
}

/** A row whose controls stand at its end, such as a text button or a switch. */
export function ControlRow({
	icon,
	title,
	tag,
	line,
	fact,
	mono,
	weight = "plain",
	tell,
	chosen,
	onOpen,
	children,
}: Pick<
	RowProps,
	"title" | "tag" | "line" | "fact" | "weight" | "tell" | "chosen" | "onOpen"
> & {
	icon?: Leading;
	/** The title is a command or a path. */
	mono?: boolean;
	children?: ReactNode;
}) {
	const inside =
		"flex min-w-0 flex-1 items-center gap-3 self-stretch py-1.5 pl-3 text-left text-body";
	const content = (
		<>
			{icon && <Slot>{leadingOf(icon)}</Slot>}
			<span className="min-w-0 flex-1">
				<span className="flex items-center gap-2">
					<span
						className={`block truncate ${WEIGHTS[weight]} ${mono ? "font-mono text-small [word-spacing:0]" : ""}`}
					>
						{title}
					</span>
					{tag}
				</span>
				{line && (
					<span className="wrap-anywhere line-clamp-2 text-pretty text-ink-2 text-small">
						{line}
					</span>
				)}
			</span>
			{fact && (
				<span
					className={`max-w-1/2 shrink-0 truncate text-small tabular-nums ${tell ? TELLS[tell] : "text-ink-2"}`}
				>
					{fact}
				</span>
			)}
		</>
	);
	return (
		<div
			className={`-mx-3 flex min-h-11 items-center gap-3 rounded-xl pr-3 transition-colors has-[>[title]:last-child]:gap-1 has-[>[title]:last-child]:pr-0.5 has-[fieldset]:pr-1 @min-[900px]/app:min-h-10 ${onOpen ? "hover:bg-surface" : ""}`}
		>
			{onOpen ? (
				<button
					type="button"
					aria-pressed={chosen}
					onClick={onOpen}
					className={inside}
				>
					{content}
				</button>
			) : (
				<div className={inside}>{content}</div>
			)}
			{children}
		</div>
	);
}

/** A row that opens in its place and shows more. */
export function Fold({
	opened = false,
	acts,
	children,
	...row
}: Pick<RowProps, "icon" | "title" | "line" | "fact" | "weight" | "tell"> & {
	/** Whether it starts open. */
	opened?: boolean;
	/** Its buttons, under what it shows. */
	acts?: ReactNode;
	children: ReactNode | ((close: () => void) => ReactNode);
}) {
	const [open, setOpen] = useState(opened);
	const inside = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (open) inside.current?.scrollIntoView({ block: "nearest" });
	}, [open]);
	return (
		<div>
			<Around className={ROW} expanded={open} onOpen={() => setOpen(!open)}>
				<Body
					{...row}
					end={
						<span
							className={`-mr-1 transition-transform ${open ? "rotate-180" : ""}`}
						>
							<Icon name="ChevronDown" size="small" line="strong" />
						</span>
					}
				/>
			</Around>
			{open && (
				<div
					ref={inside}
					className="enter scroll-my-8 pt-1 pb-3 pl-7.5 text-ink-2 text-small"
				>
					{typeof children === "function"
						? children(() => setOpen(false))
						: children}
					{acts && (
						<div className="mt-3">
							<Acts>{acts}</Acts>
						</div>
					)}
				</div>
			)}
		</div>
	);
}

/** Short lines, one under the other, such as what was read. */
export function Lines({ lines }: { lines: readonly string[] }) {
	return (
		<ul className="grid gap-1">
			{lines.map((line, index) => (
				<li key={`${index}-${line}`}>{line}</li>
			))}
		</ul>
	);
}

/** One option of a set, of which the person chooses one or several. */
export function Choice({
	name,
	title,
	detail,
	value,
	weight = "strong",
	chosen,
	several,
	onChoose,
}: {
	/** The same for every option of the set. */
	name: string;
	title: string;
	detail?: string;
	value?: ReactNode;
	weight?: Weight;
	chosen: boolean;
	/** More than one option of the set may be chosen. */
	several?: boolean;
	/** The option shows as chosen while a promise that it returns is open, and goes back if it fails. */
	onChoose: () => unknown;
}) {
	const [now, choose] = useChoice(name, chosen, several ?? false);
	return (
		<label
			className={`${LINE} @min-[900px]/app:py-2 cursor-pointer py-2.5 has-focus-visible:outline-2 has-focus-visible:outline-stone ${now ? "bg-surface" : "hover:bg-surface"}`}
		>
			<input
				type={several ? "checkbox" : "radio"}
				name={name}
				checked={now}
				onChange={() => choose(onChoose)}
				className="sr-only"
			/>
			<Slot>
				{several ? (
					<Tick on={now} />
				) : (
					<span
						className={`size-4.5 rounded-full ${now ? "border-[5.5px] border-act" : "border-[1.5px] border-ink-3"}`}
					/>
				)}
			</Slot>
			<span className="min-w-0 flex-1">
				<span className="flex items-baseline gap-3">
					<span className={`min-w-0 flex-1 truncate ${WEIGHTS[weight]}`}>
						{title}
					</span>
					<span className="shrink-0 text-ink tabular-nums">{value}</span>
				</span>
				{detail && (
					<span className="block text-ink-2 text-small">{detail}</span>
				)}
			</span>
		</label>
	);
}

/** The box of a check, without a control around it. */
export function Tick({ on, some }: { on: boolean; some?: boolean }) {
	return (
		<span
			aria-hidden
			className={`flex size-4.5 shrink-0 items-center justify-center rounded-md transition-colors ${on || some ? "bg-act text-on-act" : "bg-page shadow-[inset_0_0_0_1.5px_var(--ink-3)]"}`}
		>
			{(on || some) && (
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="3"
					strokeLinecap="round"
					strokeLinejoin="round"
					className="size-3.5"
				>
					<title>{some ? "Some" : "Chosen"}</title>
					<path d={some ? "M5 12h14" : "M20 6 9 17l-5-5"} />
				</svg>
			)}
		</span>
	);
}

/** An icon with a few words beside it, for what a page has to say. */
export function Note({
	icon,
	title,
	acts,
	ref,
	children,
}: {
	icon: Leading;
	title?: string;
	/** Its buttons, under the words. */
	acts?: ReactNode;
	ref?: Ref<HTMLDivElement>;
	children?: ReactNode;
}) {
	return (
		<div ref={ref} className="flex gap-3 text-body text-ink-2">
			<Slot>{leadingOf(icon)}</Slot>
			<div className="min-w-0 flex-1 text-pretty">
				{title && <p className="font-semibold text-ink">{title}</p>}
				{children}
				{acts && (
					<div className="mt-3">
						<Acts>{acts}</Acts>
					</div>
				)}
			</div>
		</div>
	);
}

/** One sentence under a group. */
export function Under({ children }: { children: ReactNode }) {
	return <p className="py-2 text-pretty text-ink-2 text-small">{children}</p>;
}

/** What a list says in place of its rows. */
export function Empty({ children }: { children: ReactNode }) {
	return (
		<p role="status" className="py-2 text-pretty text-body text-ink-2">
			{children}
		</p>
	);
}
