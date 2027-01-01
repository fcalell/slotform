import { isComposing } from "@ui-sdk/core";
import {
	createContext,
	type ReactNode,
	type Ref,
	use,
	useEffect,
	useRef,
	useState,
} from "react";
import { type Act, useHeld } from "../../lib/act.ts";
import type { Destination } from "../../lib/links.ts";
import { UiLocale } from "../../lib/locale.ts";
import { Neighbours, type PaneTarget } from "../../lib/panes.ts";
import { Button, ButtonIcon, ButtonText } from "../button/index.tsx";
import { Press } from "../button/press.tsx";
import { Icon } from "../icon/index.tsx";
import { Menu, type MenuItem } from "../menu/index.tsx";
import { type Running, RunningLink } from "../running/index.tsx";
import { Confirm } from "./confirm.tsx";
import { useLinkQuestion } from "./link-question.tsx";

export { Confirm };

/** What opens the menu of places on a small window. The shell gives it. */
export const PlacesMenu = createContext<(() => void) | undefined>(undefined);

/** What the shell shows over the foot of its menu, such as a player. Where the menu is a drawer it stands at the foot of a place. */
export const PlaceDock = createContext<ReactNode>(undefined);

/** What runs elsewhere and the place that holds it. The shell gives it, and a small window shows it in the bar of every pane but that place. */
export const PlaceRunning = createContext<
	| ({ running: Running; label: string; current: boolean } & Destination)
	| undefined
>(undefined);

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

/** What the pane shows is being changed. Cancel and the act that saves take the place of every other act of the bar. */
export interface Editing {
	onCancel: () => void;
	/** Saves the change, such as "Save". */
	act: Act;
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
	back?: Back | (Omit<Back, "onBack"> & Destination);
	/** The ways to look at this place, at the start of the bar. */
	views?: ReactNode;
	/** The act that the page is about, such as Save. It stands before Ask. */
	first?: ReactNode;
	editing?: Editing;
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
	...target
}: {
	icon: MenuItem["icon"];
	label: string;
	when?: When;
} & PaneTarget) {
	return (
		<span
			className={`-mx-3.25 @min-[900px]/app:-mx-2.25 ${when === "beside" ? "" : "inline-flex"} ${WHEN[when]}`}
		>
			<ButtonIcon icon={icon} label={label} {...target} />
		</span>
	);
}

function WayBack({
	to,
	closes = false,
	...way
}: NonNullable<PaneProps["back"]>) {
	const target = "onBack" in way ? { onAct: way.onBack } : way;
	const { labels } = use(UiLocale);
	const { beside, leaf } = use(Neighbours);
	if (!to && leaf === false) return null;
	if (!to && (leaf || closes) && beside === true)
		return <Exit icon="X" label={labels.close} {...target} />;
	const responsive = closes && beside === "responsive";
	if (!to)
		return (
			<>
				<Exit
					icon="ArrowLeft"
					label={labels.back}
					when={responsive ? "single" : "always"}
					{...target}
				/>
				{responsive && (
					<Exit icon="X" label={labels.close} when="beside" {...target} />
				)}
			</>
		);
	return (
		<Press
			act={{ label: labels.backTo(to), ...target }}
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
	const { labels } = use(UiLocale);
	const [now, hold] = useHeld(title);
	const [text, setText] = useState<string>();
	const left = useRef(false);
	return (
		<h1>
			<textarea
				rows={1}
				aria-label={labels.name}
				title={labels.rename}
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
	confirming,
	title,
	subtitle,
	tag,
	onRename,
	place,
	brand,
	back,
	views,
	first,
	editing,
	action,
	more = [],
	search,
	filter,
	tools,
	wide,
}: Omit<PaneProps, "children"> & { confirming?: boolean }) {
	const { labels } = use(UiLocale);
	const neighbours = use(Neighbours);
	const rootExit = neighbours.exit;
	const close = rootExit && !editing && !confirming && !back && (
		<Exit
			icon={neighbours.beside ? "X" : "ArrowLeft"}
			label={neighbours.beside ? labels.close : labels.back}
			{...rootExit}
		/>
	);
	const openMenu = use(PlacesMenu);
	const ask = use(PaneAsk);
	const mark = use(PaneMark);
	const runs = use(PlaceRunning);
	const after = (
		<>
			{tag}
			{mark}
		</>
	);
	return (
		<header
			className={`@container/head relative z-10 shrink-0 after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:bg-linear-to-b after:from-page ${title ? "after:h-6" : "after:h-3"} px-(--page-gutter)`}
		>
			<div className={`relative z-1 ${wide ? "w-full" : COLUMN}`}>
				<div className="relative flex h-15 items-center gap-3 text-ink-2 text-small">
					{close}
					{place && openMenu && (
						<Exit
							icon="Menu"
							label={labels.places}
							when="drawer"
							onAct={openMenu}
						/>
					)}
					{back && <WayBack {...back} />}
					{runs && !(place && runs.current) && (
						<RunningLink
							running={runs.running}
							href={runs.href}
							onFollow={runs.onFollow}
							label={runs.label}
						/>
					)}
					{brand && <span className="text-ink [&_svg]:h-6">{brand}</span>}
					{views}
					<div className="min-w-0 flex-1" />
					{editing ? (
						<>
							<ButtonText label={labels.cancel} onAct={editing.onCancel} />
							<Button size="row" narrow {...editing.act} primary />
						</>
					) : (
						<>
							{first}
							{ask && (
								<span data-ask className="contents">
									<AskAction ask={ask} />
								</span>
							)}
							{action}
							{more.length > 0 && (
								<Menu label={labels.more} items={more} edge />
							)}
						</>
					)}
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
						className={`relative -mx-3 flex items-center gap-1 text-ink-2 ${title === undefined ? "" : "mt-4"} ${wide ? "@min-[760px]/head:max-w-110" : ""}`}
					>
						<div className="min-w-0 flex-1">{search}</div>
						{filter}
					</div>
				)}
				{tools}
			</div>
		</header>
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
	const { name, title, search, wide, place, editing, more = [] } = head;
	const docking = use(PlaceDock);
	const dock = place && (!foot || docked) ? docking : undefined;
	const ask = use(PaneAsk);
	const end = use(PaneEnd);
	const open = !editing && (ask?.open ?? false);
	const whole = open && (ask?.whole ?? false);
	const [reviewed, setReviewed] = useState<string | null>();
	const { hidden } = use(Neighbours);
	const removing = reviewed !== undefined;
	if (
		removing &&
		(hidden || editing || !removal || reviewed !== (removal.revision ?? null))
	)
		setReviewed(undefined);
	const pane = useFocusBack(removing ? MORE : open ? ASK : undefined);
	const link = useLinkQuestion();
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
				confirming={removing || !!link.question}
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
										link.close();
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
				className={`min-h-0 flex-1 overflow-y-auto pb-8 ${whole ? "hidden" : ""} ${title ? "pt-(--page-gap)" : search ? "pt-5 @min-[900px]/app:pt-6" : "pt-3.25"} px-(--page-gutter)`}
			>
				<div className={`page-stack frame-flow grid grid-cols-1 ${column}`}>
					{link.within(children)}
					{end}
				</div>
			</div>
			{(link.question || under || open) && (
				<footer
					className={`relative flex shrink-0 flex-col pb-[max(1.25rem,env(safe-area-inset-bottom))] before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-8 before:bg-linear-to-t before:from-page ${whole ? "min-h-0 flex-1 pt-6" : open ? "max-h-1/2 pt-3" : "max-h-1/2 pt-3 @min-[900px]/app:max-h-3/5"} px-(--page-gutter) ${link.question || open || removing || foot ? "" : WHEN.drawer}`}
				>
					{over}
					<div
						className={`flex min-h-0 flex-col gap-2 ${whole ? "flex-1" : ""} ${column}`}
					>
						{link.question ?? (open ? ask?.panel : under)}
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
		| "foot"
		| "docked"
		| "editing"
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

/** A page whose content is a canvas that takes all the space. Its acts stand in the bar, so that the canvas keeps its size. */
export function CanvasPane({
	name,
	alone,
	notice,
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
			{ask?.open && (
				<div
					className={`absolute inset-x-(--page-gutter) bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-20 flex flex-col rounded-2xl shadow-(--overlay) ${alone ? "@min-[900px]/app:right-auto @min-[900px]/app:w-[calc(50%-var(--page-gutter)-var(--spacing)*1.5)]" : ""} ${ask.whole ? "h-[calc(100%-6rem)]" : "max-h-1/2"}`}
				>
					{ask.panel}
				</div>
			)}
		</section>
	);
}
