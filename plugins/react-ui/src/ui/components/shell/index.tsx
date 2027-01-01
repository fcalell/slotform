import type { IconName } from "@slotform/ui-core/descriptors";
import {
	Collapsible,
	CollapsiblePanel,
	CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import { Dialog, DialogBackdrop, DialogContent } from "@ui-sdk/react/dialog";
import {
	createContext,
	type ReactNode,
	use,
	useCallback,
	useLayoutEffect,
	useMemo,
	useState,
} from "react";
import type { Destination } from "../../lib/links.ts";
import { UiLocale } from "../../lib/locale.ts";
import { Follow, useRoute } from "../../lib/navigate.ts";
import { InPanes, Neighbours } from "../../lib/panes.ts";
import { PortalContainer } from "../../lib/portal.ts";
import { useChoices } from "../../lib/saved.ts";
import { ButtonIcon } from "../button/index.tsx";
import { Icon } from "../icon/index.tsx";
import { Notices } from "../notices/index.tsx";
import { PlaceDock, PlaceRunning, PlacesMenu } from "../pane/index.tsx";
import { type Running, RunningMark } from "../running/index.tsx";
import { Stone } from "../stone/index.tsx";

/** Whether the app draws the top of its own window, with the system's buttons over it. */
export const OwnWindow = createContext(false);

function Stage({ children }: { children: ReactNode }) {
	const [box, setBox] = useState<HTMLDivElement | null>(null);
	const own = use(OwnWindow);
	return (
		<div
			ref={setBox}
			data-look=""
			className="@container/app fixed inset-0 overflow-hidden bg-page font-sans text-ink antialiased"
		>
			<div className="flex h-full flex-col">
				{own && (
					<div className="h-7 shrink-0 bg-page [app-region:drag] @min-[900px]/app:bg-ground" />
				)}
				<div className="relative min-h-0 flex-1">
					<PortalContainer value={box}>
						{children}
						<Notices />
					</PortalContainer>
				</div>
			</div>
		</div>
	);
}

export interface GateProps {
	/** How many steps there are, and the one shown, counted from 0. */
	steps?: { readonly of: number; readonly at: number };
	/** One `Pane`. */
	children: ReactNode;
}

/** What stands before an app: one pane in the middle of the window, or the whole of a small one. */
export function Gate({ steps, children }: GateProps) {
	const { labels } = use(UiLocale);
	return (
		<Stage>
			<div className="flex h-full items-center justify-center bg-ground @min-[900px]/app:p-6">
				<div className="relative h-full w-full overflow-hidden bg-page @min-[900px]/app:h-[min(44rem,100%)] @min-[900px]/app:max-w-150 @min-[900px]/app:rounded-3xl">
					{steps && (
						<div
							role="img"
							aria-label={labels.step(steps.at + 1, steps.of)}
							className="absolute inset-x-0 top-[env(safe-area-inset-top)] z-20 flex h-15 items-center gap-1.5 px-(--page-gutter)"
						>
							{Array.from({ length: steps.of }, (_, step) => (
								<span
									key={step}
									className={`h-1 flex-1 rounded-full ${step <= steps.at ? "bg-ink" : "bg-pressed"}`}
								/>
							))}
						</div>
					)}
					{children}
				</div>
			</div>
		</Stage>
	);
}

/** One line of the menu. */
export interface Place extends Destination {
	key: string;
	label: string;
	icon: IconName;
	/** How many things wait for the person there. */
	waiting?: number;
	/** What runs elsewhere and is opened from this place. */
	running?: Running;
}

/** Places under one title that folds. The menu remembers on the device which ones are folded, and opens the one that holds the place on screen. */
export interface PlaceGroup {
	title: string;
	/** Makes the title a line like a place, with its places set in under it. It starts folded, where a group without an icon starts open. */
	icon?: IconName;
	places: readonly Place[];
}

export interface ShellProps {
	/** The app's name as a drawing, in the color of the text. */
	brand: ReactNode;
	places: readonly Place[];
	groups?: readonly PlaceGroup[];
	/** The places at the foot of the menu, such as the settings. */
	foot: readonly Place[];
	/** The key of the place that is on screen. */
	at: string;
	/** What stands over the foot of the menu, such as a player. Where the menu is a drawer it stands at the foot of each place too. */
	dock?: ReactNode;
	/** One `Panes`. */
	children: ReactNode;
}

const LINE =
	"flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left font-medium text-body transition @min-[900px]/app:h-9 @min-[900px]/app:text-[0.875rem]";
const HEADING =
	"mt-5 mb-0.5 flex h-7 w-full items-center gap-1.5 rounded-xl px-3 text-left text-small transition-colors";
const CURRENT = "bg-page text-ink";
const HOVERED = "hover:bg-page/60 hover:text-ink";

function Waiting({ count }: { count: number }) {
	const { labels } = use(UiLocale);
	if (count === 0) return null;
	return (
		<span className="flex items-center gap-1.5 font-semibold text-ink text-small tabular-nums">
			<Stone />
			{count}
			<span className="sr-only">{labels.waitingForYou}</span>
		</span>
	);
}

function PlaceLine({
	place: { label, icon, href, onFollow, waiting = 0, running },
	current,
	bare,
}: {
	place: Place;
	current: boolean;
	bare?: boolean;
}) {
	return (
		<Follow onFollow={onFollow}>
			<a
				href={href}
				aria-current={current ? "page" : undefined}
				className={`${LINE} ${current ? CURRENT : `text-ink-2 ${HOVERED}`}`}
			>
				{!bare && <Icon name={icon} />}
				<span className="min-w-0 flex-1 truncate">{label}</span>
				{running && (
					<span className="flex min-w-0 max-w-25">
						<RunningMark running={running} />
					</span>
				)}
				<Waiting count={waiting} />
			</a>
		</Follow>
	);
}

function Level({
	group: { title, icon, places },
	at,
}: {
	group: PlaceGroup;
	at: string;
}) {
	const names = useMemo(() => [title], [title]);
	const { chosen, choose } = useChoices("menu", names);
	const open = chosen[title] ?? icon === undefined;
	const holds = places.some(({ key }) => key === at);
	useLayoutEffect(() => {
		if (holds) choose(title, true);
	}, [holds, title, choose]);
	const hidden = open
		? 0
		: places.reduce((sum, { waiting = 0 }) => sum + waiting, 0);
	const lit = holds && !open;
	const quiet = icon ? "text-ink-2" : "text-ink-3";
	const chevron = (
		<span
			className={`flex shrink-0 transition-transform ${open ? "" : "-rotate-90"}`}
		>
			<Icon name="ChevronDown" size="small" line="strong" />
		</span>
	);
	return (
		<Collapsible
			open={open}
			onOpenChange={(next) => choose(title, next)}
			className="grid grid-cols-1 gap-0.5"
		>
			<CollapsibleTrigger
				aria-current={lit ? "true" : undefined}
				className={`${icon ? LINE : HEADING} ${lit ? CURRENT : `${quiet} ${HOVERED}`}`}
			>
				{icon && <Icon name={icon} />}
				<span className={icon ? "min-w-0 flex-1 truncate" : "min-w-0 truncate"}>
					{title}
				</span>
				{icon && <Waiting count={hidden} />}
				{chevron}
				{!icon && (
					<span className="ml-auto">
						<Waiting count={hidden} />
					</span>
				)}
			</CollapsibleTrigger>
			{open && (
				<CollapsiblePanel
					className={`grid grid-cols-1 gap-0.5 ${icon ? "pl-7.5" : ""}`}
				>
					{places.map((place) => (
						<PlaceLine
							key={place.key}
							place={place}
							current={place.key === at}
							bare={icon !== undefined}
						/>
					))}
				</CollapsiblePanel>
			)}
		</Collapsible>
	);
}

function Navigation({
	brand,
	places,
	groups = [],
	foot,
	at,
	dock,
}: Omit<ShellProps, "children">) {
	const { labels } = use(UiLocale);
	const lines = (all: readonly Place[]) =>
		all.map((place) => (
			<PlaceLine key={place.key} place={place} current={place.key === at} />
		));
	return (
		<nav aria-label={labels.places} className="flex h-full flex-col p-3">
			<div className="flex h-11 items-center px-3 text-ink *:h-6 @min-[900px]/app:h-9">
				{brand}
			</div>
			<div className="mt-4 grid grid-cols-1 gap-0.5">{lines(places)}</div>
			<div className="mt-0.5 grid min-h-0 grid-cols-1 content-start gap-0.5 overflow-y-auto">
				{groups.map((group) => (
					<Level key={group.title} group={group} at={at} />
				))}
			</div>
			<div className="mt-auto grid grid-cols-1 gap-2 pt-2">
				{dock}
				<div className="grid grid-cols-1 gap-0.5">{lines(foot)}</div>
			</div>
		</nav>
	);
}

function Drawer({
	onClose,
	...navigation
}: Omit<ShellProps, "children"> & { onClose: () => void }) {
	const { labels } = use(UiLocale);
	const container = use(PortalContainer);
	return (
		<Dialog
			container={container}
			open
			onOpenChange={(open) => {
				if (!open) onClose();
			}}
		>
			<DialogBackdrop className="fixed inset-0 z-20 bg-black/40 @min-[900px]/app:hidden" />
			<DialogContent
				aria-label={labels.menu}
				className="enter fixed inset-y-0 left-0 z-20 w-72 rounded-r-3xl bg-ground shadow-2xl outline-none @min-[900px]/app:hidden"
			>
				<Navigation {...navigation} />
				<span className="absolute top-3 right-3">
					<ButtonIcon icon="X" label={labels.close} onAct={onClose} />
				</span>
			</DialogContent>
		</Dialog>
	);
}

/** The frame of an app: its menu beside the panes, or in a drawer on a small window. */
export function Shell({ children, ...navigation }: ShellProps) {
	const route = useRoute();
	const [openAt, setOpenAt] = useState<string>();
	const open = openAt === route;
	const { places, groups = [], at } = navigation;
	const holder = [...places, ...groups.flatMap(({ places }) => places)].find(
		({ running }) => running,
	);
	const close = () => setOpenAt(undefined);
	if (openAt !== undefined && !open) close();
	const desktop = useCallback((nav: HTMLDivElement | null) => {
		if (!nav) return;
		const observer = new ResizeObserver(() => {
			if (nav.getClientRects().length) setOpenAt(undefined);
		});
		observer.observe(nav);
		return () => observer.disconnect();
	}, []);
	return (
		<Stage>
			<PlacesMenu value={() => setOpenAt(route)}>
				<div className="flex h-full @min-[900px]/app:gap-2 @min-[900px]/app:bg-ground @min-[900px]/app:p-2">
					<div
						ref={open ? desktop : undefined}
						className="hidden w-58 shrink-0 @min-[900px]/app:block"
					>
						<Navigation {...navigation} />
					</div>
					<PlaceRunning
						value={
							holder?.running && {
								running: holder.running,
								href: holder.href,
								onFollow: holder.onFollow,
								label: holder.label,
								current: holder.key === at,
							}
						}
					>
						<PlaceDock value={navigation.dock}>{children}</PlaceDock>
					</PlaceRunning>
				</div>
				{open && <Drawer {...navigation} onClose={close} />}
			</PlacesMenu>
		</Stage>
	);
}

function Column({
	shown,
	beside,
	children,
}: {
	shown: boolean;
	beside: "responsive" | false;
	children: ReactNode;
}) {
	const visibility = beside === "responsive" ? "@min-[1120px]/app:block" : "";
	return (
		<section
			className={`min-w-0 flex-1 basis-0 overflow-hidden bg-page @min-[900px]/app:rounded-3xl ${visibility} ${shown ? "" : "hidden"}`}
		>
			<Neighbours value={{ beside, hidden: false }}>
				<InPanes value={true}>{children}</InPanes>
			</Neighbours>
		</section>
	);
}

export interface PanesProps {
	/** The place's own content. It stays where it is. */
	left: ReactNode;
	/** What is opened. Without it the left one takes the whole width. */
	right?: ReactNode;
	/** The one that a window with room for one pane shows. */
	front: "left" | "right";
}

/** An equal pair of standalone panes with a narrow-window foreground. */
export function Panes({ left, right, front }: PanesProps) {
	const paired = right !== undefined;
	return (
		<>
			<Column
				shown={front === "left" || !paired}
				beside={paired ? "responsive" : false}
			>
				{left}
			</Column>
			{paired && (
				<Column shown={front === "right"} beside="responsive">
					{right}
				</Column>
			)}
		</>
	);
}
