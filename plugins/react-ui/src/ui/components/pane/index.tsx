import { isComposing } from "@ui-sdk/core";
import {
	Children,
	createContext,
	type ReactNode,
	type Ref,
	use,
	useEffect,
	useRef,
	useState,
} from "react";
import { type Act, useHeld } from "../../lib/act.ts";
import { Actions, Button, ButtonIcon, ButtonText } from "../button/index.tsx";
import { Press } from "../button/press.tsx";
import { Icon } from "../icon/index.tsx";
import { Menu, type MenuItem } from "../menu/index.tsx";

/** What opens the menu of places on a small window. The shell gives it. */
export const PlacesMenu = createContext<(() => void) | undefined>(undefined);

/** What the shell shows over the foot of its menu, such as a player. Where the menu is a drawer it stands at the foot of a place. */
export const PlaceDock = createContext<ReactNode>(undefined);

/** A conversation about what the pane shows, opened from its bar and drawn at its foot. */
export interface PaneAsking {
	/** The word on the button that opens it. */
	label: string;
	open: boolean;
	/** It fills the pane. */
	whole: boolean;
	onOpen: () => void;
	onClose: () => void;
	/** The conversation: a `TalkPanel`. */
	panel: ReactNode;
}

/** Gives the pane under it a conversation, so that no page has to pass it on. */
export const PaneAsk = createContext<PaneAsking | undefined>(undefined);

/** What every pane under it shows after its own content, such as links. */
export const PaneEnd = createContext<ReactNode>(undefined);

/** The mark after the title of every pane under it, such as what the thing belongs to. */
export const PaneMark = createContext<ReactNode>(undefined);

const EDGE = "px-5 @min-[900px]/app:px-7";
const COLUMN = "mx-auto w-full max-w-194";
const TITLE =
	"text-balance font-semibold text-ink text-title tracking-[-0.012em]";

const WHEN = {
	always: "",
	drawer: "@min-[900px]/app:hidden",
	single: "@min-[1120px]/app:hidden",
	beside: "hidden @min-[1120px]/app:inline-flex",
};

type When = keyof typeof WHEN;

/** The way back at the start of a pane's bar. */
export interface Back {
	onBack: () => void;
	/** Where it goes, in words. Without it the way back is an arrow alone. */
	to?: string;
	/** Going back closes this pane, so a cross stands there where another pane is beside it. */
	closes?: boolean;
}

/** What removes the thing of the pane. It stands last in the menu, and is confirmed at the foot of the pane. */
export interface Removal {
	/** Changing this version of the removal target closes an open confirmation. */
	revision?: string;
	label: string;
	line: string;
	icon?: MenuItem["icon"];
	/** What is lost, in words. */
	text: string;
	/** What else has to be decided, such as a check box. */
	ask?: ReactNode;
	act: Act;
	blocked?: string;
}

export interface PaneProps {
	/** What the pane is, for a screen reader. A title says it by itself. */
	name?: string;
	title?: string;
	/** A line under the title. A `TextLink` may stand in it. */
	subtitle?: ReactNode;
	/** A `Tag` after the title. */
	tag?: ReactNode;
	/** The person can write a new name in the title. The new name shows while a promise that it returns is open, and goes back if it fails. */
	onRename?: (title: string) => unknown;
	/** This is the first page of a place, so a small window shows the menu at its start. */
	place?: boolean;
	/** The mark of the app where the way back would stand, for a pane in a `Gate`. */
	brand?: ReactNode;
	back?: Back;
	/** The ways to look at this place, at the start of the bar. */
	views?: ReactNode;
	/** The act that the page is about, such as Save. It stands before Ask. */
	first?: ReactNode;
	/** The acts at the end of the bar. */
	action?: ReactNode;
	more?: readonly MenuItem[];
	removal?: Removal;
	search?: ReactNode;
	filter?: ReactNode;
	/** One line under the title, such as the filter in use. */
	tools?: ReactNode;
	foot?: ReactNode;
	/** What the shell docks, such as a player, stands over this foot on a small window. Without it the foot takes its place. */
	docked?: boolean;
	/** Something that floats over the end of the content. */
	over?: ReactNode;
	/** The content takes the full width, such as a canvas. */
	wide?: boolean;
	scroller?: Ref<HTMLDivElement>;
	onScroll?: () => void;
	children: ReactNode;
}

function Exit({
	icon,
	label,
	when = "always",
	onAct,
}: {
	icon: MenuItem["icon"];
	label: string;
	when?: When;
	onAct: () => void;
}) {
	return (
		<span
			className={`-mx-3.25 @min-[900px]/app:-mx-2.25 ${when === "beside" ? "" : "inline-flex"} ${WHEN[when]}`}
		>
			<ButtonIcon icon={icon} label={label} onAct={onAct} />
		</span>
	);
}

function WayBack({ onBack, to, closes = false }: Back) {
	if (!to)
		return (
			<>
				<Exit
					icon="ArrowLeft"
					label="Back"
					when={closes ? "single" : "always"}
					onAct={onBack}
				/>
				{closes && <Exit icon="X" label="Close" when="beside" onAct={onBack} />}
			</>
		);
	return (
		<Press
			act={{ label: `Back to ${to}`, onAct: onBack }}
			named
			className="-mx-3 flex h-11 min-w-0 items-center gap-2 rounded-xl px-3 font-semibold transition-colors hover:bg-surface hover:text-ink @min-[900px]/app:-mx-2.25 @min-[900px]/app:h-9 @min-[900px]/app:px-2.25"
		>
			<Icon name="ArrowLeft" />
			<span className="truncate">{to}</span>
		</Press>
	);
}

function Naming({
	title,
	onRename,
}: {
	title: string;
	onRename: (title: string) => unknown;
}) {
	const [now, hold] = useHeld(title);
	const [text, setText] = useState<string>();
	const left = useRef(false);
	return (
		<h1>
			<textarea
				rows={1}
				aria-label="Name"
				title="Rename"
				value={text ?? now}
				spellCheck={false}
				onChange={(event) => setText(event.target.value.replace(/\n/g, ""))}
				onBlur={() => {
					const next = text?.trim();
					if (!left.current && next && next !== now)
						hold(next, () => onRename(next));
					left.current = false;
					setText(undefined);
				}}
				onKeyDown={(event) => {
					if (event.defaultPrevented || isComposing(event)) return;
					if (event.key === "Escape" && text !== undefined) {
						event.stopPropagation();
						left.current = true;
					} else if (event.key !== "Enter") return;
					event.preventDefault();
					event.currentTarget.blur();
				}}
				className={`-mx-2 field-sizing-content block min-w-32 max-w-[calc(100%+1rem)] resize-none rounded-lg bg-transparent px-2 outline-none transition-colors hover:bg-surface focus:bg-surface ${TITLE}`}
			/>
		</h1>
	);
}

function AskAction({ ask }: { ask: PaneAsking }) {
	return (
		<ButtonText
			icon="MessageCircle"
			label={ask.label}
			pressed={ask.open}
			onAct={ask.open ? ask.onClose : ask.onOpen}
		/>
	);
}

function Head({
	title,
	subtitle,
	tag,
	onRename,
	place,
	brand,
	back,
	views,
	first,
	action,
	more = [],
	search,
	filter,
	tools,
	wide,
}: Omit<PaneProps, "children">) {
	const openMenu = use(PlacesMenu);
	const ask = use(PaneAsk);
	const mark = use(PaneMark);
	const after = (
		<>
			{tag}
			{mark}
		</>
	);
	return (
		<header
			className={`@container/head relative z-10 shrink-0 after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:bg-linear-to-b after:from-page ${title ? "after:h-6" : "after:h-3"} ${EDGE}`}
		>
			<div className={`relative z-1 ${wide ? "w-full" : COLUMN}`}>
				<div className="relative flex h-15 items-center gap-3 text-ink-2 text-small">
					{place && openMenu && (
						<Exit icon="Menu" label="Places" when="drawer" onAct={openMenu} />
					)}
					{back && <WayBack {...back} />}
					{brand && <span className="text-ink [&_svg]:h-6">{brand}</span>}
					{views}
					<div className="min-w-0 flex-1" />
					{first}
					{ask && (
						<span data-ask className="contents">
							<AskAction ask={ask} />
						</span>
					)}
					{action}
					{more.length > 0 && <Menu label="More" items={more} edge />}
				</div>
				{title &&
					(onRename ? (
						<div className="mt-2 flex items-center gap-2">
							<Naming key={title} title={title} onRename={onRename} />
							{after}
						</div>
					) : (
						<h1 className={`mt-2 ${TITLE}`}>
							{title}{" "}
							<span className="ml-1 inline-flex align-middle tracking-normal">
								{after}
							</span>
						</h1>
					))}
				{subtitle && (
					<p className="wrap-anywhere mt-1 text-pretty text-body text-ink-2">
						{subtitle}
					</p>
				)}
				{search && (
					<div
						className={`relative flex items-center gap-1 text-ink-2 ${title === undefined ? "" : "mt-4"} ${wide ? "@min-[760px]/head:max-w-110" : ""}`}
					>
						<div className="min-w-0 flex-1">{search}</div>
						{filter && (
							<span className="-mr-3 @min-[900px]/app:-mr-2">{filter}</span>
						)}
					</div>
				)}
				{tools}
			</div>
		</header>
	);
}

function focusQuestion(box: HTMLFieldSetElement | null) {
	if (!box) return;
	const owner = box.ownerDocument;
	const from = owner.activeElement;
	box.lastElementChild?.querySelector("button")?.focus({ preventScroll: true });
	return () => {
		const active = owner.activeElement;
		if (active !== owner.body && !box.contains(active)) return;
		if (from instanceof HTMLElement && from.isConnected)
			from.focus({ preventScroll: true });
	};
}

/** The question before something that cannot be undone, at the foot of its pane. */
export function Confirm({
	text,
	act,
	children,
	onKeep,
}: {
	text: string;
	act: Act;
	/** What the question is about, such as a list. The question then stands over it. */
	children?: ReactNode;
	onKeep: () => void;
}) {
	const heads = Children.toArray(children).length > 0;
	return (
		<fieldset
			ref={focusQuestion}
			aria-label={text}
			onKeyDown={(event) => {
				if (
					event.key !== "Escape" ||
					event.defaultPrevented ||
					isComposing(event)
				)
					return;
				event.stopPropagation();
				onKeep();
			}}
			className="enter grid min-w-0 gap-3"
		>
			{heads && <p className="text-pretty text-body text-ink">{text}</p>}
			{children}
			<Actions question={heads ? undefined : text}>
				<Button size="large" label="Cancel" onAct={onKeep} />
				<Button size="large" {...act} primary />
			</Actions>
		</fieldset>
	);
}

const MORE = "[aria-haspopup=menu]";
const ASK = "[data-ask] button";

function useFocusBack(from: string | undefined) {
	const pane = useRef<HTMLElement>(null);
	useEffect(() => {
		if (!from) return;
		const root = pane.current;
		return () => {
			if (document.activeElement === document.body)
				root?.querySelector<HTMLElement>(from)?.focus({ preventScroll: true });
		};
	}, [from]);
	return pane;
}

/** One page: a bar with its acts, a title, its content, and a foot that stays in place while the content moves. */
export function Pane({
	removal,
	foot,
	docked = false,
	over,
	scroller,
	onScroll,
	children,
	...head
}: PaneProps) {
	const { name, title, search, wide, place, more = [] } = head;
	const docking = use(PlaceDock);
	const dock = place && (!foot || docked) ? docking : undefined;
	const ask = use(PaneAsk);
	const end = use(PaneEnd);
	const open = ask?.open ?? false;
	const whole = open && (ask?.whole ?? false);
	const [reviewed, setReviewed] = useState<string | null>();
	const removing = reviewed !== undefined;
	if (removing && (!removal || reviewed !== (removal.revision ?? null)))
		setReviewed(undefined);
	const pane = useFocusBack(removing ? MORE : open ? ASK : undefined);
	const column = wide ? "w-full" : COLUMN;
	const under =
		removing && removal ? (
			<Confirm
				text={removal.text}
				act={removal.act}
				onKeep={() => setReviewed(undefined)}
			>
				{removal.ask}
			</Confirm>
		) : (
			(dock || foot) && (
				<>
					{dock && <div className={WHEN.drawer}>{dock}</div>}
					{foot}
				</>
			)
		);
	return (
		<section
			ref={pane}
			aria-label={title ?? name}
			className="flex h-full min-w-0 flex-col pt-[env(safe-area-inset-top)]"
		>
			<Head
				{...head}
				more={
					removal
						? [
								...more,
								{
									key: "removal",
									icon: removal.icon ?? "Trash2",
									label: removal.label,
									line: removal.line,
									blocked: removal.blocked,
									onAct: () => {
										ask?.onClose();
										setReviewed(removal.revision ?? null);
									},
								},
							]
						: more
				}
			/>
			<div
				ref={scroller}
				onScroll={onScroll}
				className={`min-h-0 flex-1 overflow-y-auto pb-8 ${whole ? "hidden" : ""} ${title ? "pt-6 @min-[900px]/app:pt-8" : search ? "pt-5 @min-[900px]/app:pt-6" : "pt-3.25"} ${EDGE}`}
			>
				<div
					className={`grid grid-cols-1 gap-6 @min-[900px]/app:gap-8 ${column}`}
				>
					{children}
					{end}
				</div>
			</div>
			{(under || open) && (
				<footer
					className={`relative flex shrink-0 flex-col pb-[max(1.25rem,env(safe-area-inset-bottom))] before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-8 before:bg-linear-to-t before:from-page ${whole ? "min-h-0 flex-1 pt-6" : open ? "max-h-1/2 pt-3" : "max-h-1/2 pt-3 @min-[900px]/app:max-h-3/5"} ${EDGE} ${open || removing || foot ? "" : WHEN.drawer}`}
				>
					{over}
					<div
						className={`flex min-h-0 flex-col gap-2 ${whole ? "flex-1" : ""} ${column}`}
					>
						{open ? ask?.panel : under}
					</div>
				</footer>
			)}
		</section>
	);
}

export interface CanvasPaneProps
	extends Omit<
		PaneProps,
		| "removal"
		| "docked"
		| "over"
		| "wide"
		| "scroller"
		| "onScroll"
		| "children"
	> {
	/** No second pane stands beside it, so its bar and its conversation take their part of the full width. */
	alone: boolean;
	/** What floats over the top of the canvas. */
	notice?: ReactNode;
	children: ReactNode;
}

/** A page whose content is a canvas that takes all the space. */
export function CanvasPane({
	name,
	alone,
	notice,
	foot,
	children,
	...head
}: CanvasPaneProps) {
	const ask = use(PaneAsk);
	const pane = useFocusBack(ask?.open ? ASK : undefined);
	return (
		<section
			ref={pane}
			aria-label={head.title ?? name}
			className="relative flex h-full min-w-0 flex-col pt-[env(safe-area-inset-top)]"
		>
			<Head {...head} wide={alone} />
			<div className="relative min-h-0 flex-1">
				{children}
				{notice && (
					<div className="pointer-events-none absolute inset-x-3 top-3 flex justify-center *:pointer-events-auto">
						{notice}
					</div>
				)}
			</div>
			{foot && !ask?.open && (
				<footer
					className={`shrink-0 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] ${EDGE}`}
				>
					{foot}
				</footer>
			)}
			{ask?.open && (
				<div
					className={`absolute inset-x-5 @min-[900px]/app:inset-x-7 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-20 flex flex-col rounded-2xl shadow-(--overlay) ${alone ? "@min-[900px]/app:right-auto @min-[900px]/app:left-7 @min-[900px]/app:w-[calc(50%-2.125rem)]" : ""} ${ask.whole ? "h-[calc(100%-6rem)]" : "max-h-1/2"}`}
				>
					{ask.panel}
				</div>
			)}
		</section>
	);
}
