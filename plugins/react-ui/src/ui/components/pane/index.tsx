import { createContext, type ReactNode, type Ref, use, useState } from "react";
import type { Act } from "../../lib/act.ts";
import { Actions, Button, IconButton } from "../button/index.tsx";
import { Press } from "../button/press.tsx";
import { Icon } from "../icon/index.tsx";
import { Menu, type MenuItem } from "../menu/index.tsx";

/** What opens the menu of places on a small window. The shell gives it. */
export const PlacesMenu = createContext<(() => void) | undefined>(undefined);

const EDGE = "px-5 @min-[900px]/app:px-7";
const COLUMN = "mx-auto w-full max-w-194";
const TITLE =
	"text-balance font-semibold text-ink text-title tracking-[-0.012em]";

const WHEN = {
	always: "",
	drawer: "@min-[900px]/app:hidden",
	single: "@min-[1120px]/app:hidden",
};

/** When a part of a pane shows: always, only where the menu is a drawer, or only where one pane is on screen. */
export type When = keyof typeof WHEN;

/** The way back at the start of a pane's bar. */
export interface Back {
	onBack: () => void;
	/** Where it goes, in words. Without it the way back is an arrow alone. */
	to?: string;
	when?: When;
}

/** What removes the thing of the pane. It stands last in the menu, and is confirmed at the foot of the pane. */
export interface Removal {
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
	subtitle?: string;
	/** A `Tag` after the title. */
	tag?: ReactNode;
	/** The person can write a new name in the title. */
	onRename?: (title: string) => void;
	/** This is the first page of a place, so a small window shows the menu at its start. */
	place?: boolean;
	back?: Back;
	/** The ways to look at this place, at the start of the bar. */
	views?: ReactNode;
	/** The acts at the end of the bar. */
	action?: ReactNode;
	more?: readonly MenuItem[];
	removal?: Removal;
	search?: ReactNode;
	filter?: ReactNode;
	/** One line under the title, such as the filter in use. */
	tools?: ReactNode;
	foot?: ReactNode;
	footWhen?: When;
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
			className={`-mx-3.25 inline-flex @min-[900px]/app:-mx-2.25 ${WHEN[when]}`}
		>
			<IconButton icon={icon} label={label} onAct={onAct} />
		</span>
	);
}

function WayBack({ onBack, to, when = "always" }: Back) {
	if (!to)
		return <Exit icon="ArrowLeft" label="Back" when={when} onAct={onBack} />;
	return (
		<Press
			act={{ label: `Back to ${to}`, onAct: onBack }}
			named
			className={`-mx-3 flex h-11 min-w-0 items-center gap-2 rounded-xl px-3 font-semibold transition-colors hover:bg-surface hover:text-ink @min-[900px]/app:-mx-2.25 @min-[900px]/app:h-9 @min-[900px]/app:px-2.25 ${WHEN[when]}`}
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
	onRename: (title: string) => void;
}) {
	const [text, setText] = useState<string>();
	return (
		<h1>
			<textarea
				rows={1}
				aria-label="Name"
				title="Rename"
				value={text ?? title}
				spellCheck={false}
				onChange={(event) => setText(event.target.value.replace(/\n/g, ""))}
				onBlur={() => {
					const next = text?.trim();
					if (next && next !== title) onRename(next);
					setText(undefined);
				}}
				onKeyDown={(event) => {
					if (event.key === "Enter") event.currentTarget.blur();
				}}
				className={`-mx-2 field-sizing-content block min-w-32 max-w-[calc(100%+1rem)] resize-none rounded-lg bg-transparent px-2 outline-none transition-colors hover:bg-surface focus:bg-surface ${TITLE}`}
			/>
		</h1>
	);
}

function Head({
	title,
	subtitle,
	tag,
	onRename,
	place,
	back,
	views,
	action,
	more = [],
	search,
	filter,
	tools,
	wide,
}: Omit<PaneProps, "children">) {
	const openMenu = use(PlacesMenu);
	return (
		<header
			className={`@container/head relative z-10 shrink-0 after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:bg-linear-to-b after:from-page ${title ? "after:h-6" : "after:h-3"} ${EDGE}`}
		>
			<div className={wide ? "w-full" : COLUMN}>
				<div className="relative flex h-15 items-center gap-3 text-ink-2 text-small">
					{place && openMenu && (
						<Exit icon="Menu" label="Places" when="drawer" onAct={openMenu} />
					)}
					{back && <WayBack {...back} />}
					{views}
					<div className="min-w-0 flex-1" />
					{action}
					{more.length > 0 && <Menu label="More" items={more} edge />}
				</div>
				{title &&
					(onRename ? (
						<div className="mt-2 flex items-center gap-2">
							<Naming key={title} title={title} onRename={onRename} />
							{tag}
						</div>
					) : (
						<h1 className={`mt-2 ${TITLE}`}>
							{title}{" "}
							<span className="ml-1 inline-flex align-middle tracking-normal">
								{tag}
							</span>
						</h1>
					))}
				{subtitle && (
					<p className="mt-1 text-pretty text-body text-ink-2">{subtitle}</p>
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

/** The question before something that cannot be undone, at the foot of its pane. */
export function Confirm({
	text,
	act,
	children,
	onKeep,
}: {
	text: string;
	act: Act;
	children?: ReactNode;
	onKeep: () => void;
}) {
	return (
		<div className="enter grid gap-3">
			<p className="text-pretty text-body text-ink">{text}</p>
			{children}
			<Actions>
				<Button size="large" label="Cancel" onAct={onKeep} />
				<Button size="large" {...act} primary />
			</Actions>
		</div>
	);
}

/** One page: a bar with its acts, a title, its content, and a foot that stays in place while the content moves. */
export function Pane({
	removal,
	foot,
	footWhen = "always",
	over,
	scroller,
	onScroll,
	children,
	...head
}: PaneProps) {
	const { name, title, search, wide, more = [] } = head;
	const [removing, setRemoving] = useState(false);
	const column = wide ? "w-full" : COLUMN;
	const under =
		removing && removal ? (
			<Confirm
				text={removal.text}
				act={removal.act}
				onKeep={() => setRemoving(false)}
			>
				{removal.ask}
			</Confirm>
		) : (
			foot
		);
	return (
		<section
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
									onAct: () => setRemoving(true),
								},
							]
						: more
				}
			/>
			<div
				ref={scroller}
				onScroll={onScroll}
				className={`min-h-0 flex-1 overflow-y-auto pb-8 ${title ? "pt-6 @min-[900px]/app:pt-8" : search ? "pt-5 @min-[900px]/app:pt-6" : "pt-3.25"} ${EDGE}`}
			>
				<div
					className={`grid grid-cols-1 gap-6 @min-[900px]/app:gap-8 ${column}`}
				>
					{children}
				</div>
			</div>
			{under && (
				<footer
					className={`relative flex max-h-1/2 shrink-0 flex-col pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-8 before:bg-linear-to-t before:from-page @min-[900px]/app:max-h-3/5 ${EDGE} ${removing ? "" : WHEN[footWhen]}`}
				>
					{over}
					<div className={`flex min-h-0 flex-col gap-2 ${column}`}>{under}</div>
				</footer>
			)}
		</section>
	);
}
