import { Drawer } from "@base-ui/react/drawer";
import { Popover } from "@base-ui/react/popover";
import { cn } from "@slotform/ui-core/cn";
import type { PlaceSpec } from "@slotform/ui-core/descriptors";
import { PAINT_ROWS } from "@slotform/ui-core/paint";
import { ShellHome } from "@slotform/ui-core/react/frame";
import {
	FrameHolds,
	useFrame,
	useSelections,
} from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import {
	type Datum,
	isEnded,
	isSelection,
	paints,
} from "@slotform/ui-core/read";
import { PRESS_WASH, text } from "@slotform/ui-core/roster/shared";
import { LAYER_SCRIM, SCRIM } from "@slotform/ui-core/roster/sheet";
import {
	placeRow,
	SHELL_BANNER,
	SHELL_COLUMN,
	SHELL_COLUMN_BESIDE,
	SHELL_COLUMN_FOOT,
	SHELL_COLUMN_FOOT_INSET,
	SHELL_DRAWER,
	SHELL_FOOT,
	SHELL_GROUP_LABEL,
	SHELL_GROUP_NAME,
	SHELL_GROUP_NAMES,
	SHELL_INSET,
	SHELL_LAYER,
	SHELL_LOCKUP,
	SHELL_PAGE_FLOOR,
	SHELL_PEEK,
	SHELL_PEEK_EDGE,
	SHELL_PEEK_LAYER,
	SHELL_PLACES,
	SHELL_SIDEBAR,
	SWITCHER_REGION,
} from "@slotform/ui-core/roster/shell";
import { textStrong } from "@slotform/ui-core/roster/text";
import { flatPlaces, placeTrail, trailEnds } from "@slotform/ui-core/route";
import { type ReactNode, useId, useMemo, useState } from "react";
import type { Closed } from "../../../lib/closed.ts";
import { PlaceTrail, ShellMenu } from "../../../lib/container.ts";
import { useFits } from "../../../lib/fit.ts";
import { useDocked, useFolds } from "../../../lib/folds.ts";
import { type AppLockup, useLockup } from "../../../lib/lockup.tsx";
import { follow, isPage, navigate, useRoute } from "../../../lib/navigate.ts";
import { PAINT_BOX, Painted } from "../../../lib/paint.tsx";
import { PortalContainer } from "../../../lib/portal.ts";
import { FrameBody } from "../../../lib/read.tsx";
import { SHEET_BACKDROP } from "../../../lib/walk-classes.ts";
import { Icon } from "../../atoms/icon/index.tsx";
import { Turn } from "../../atoms/turn.tsx";
import { Button } from "../button/index.tsx";
import { ContainerHost, ContainerMain } from "./host.tsx";
import { Panes } from "./panes.tsx";
import {
	LABEL,
	NAV_ROW_BOX,
	onTrail,
	placeCurrent,
	placeGlyph,
	placeLabel,
} from "./row.ts";
import { type Switcher, SwitcherPick } from "./switcher.tsx";
import { PlaceTree } from "./tree.tsx";

export { Panes };

const BOX = "flex h-dvh overflow-hidden";
const KIOSK = "flex flex-col h-dvh overflow-hidden";
const SIDEBAR = "relative flex flex-col shrink-0 min-h-0";
const REGION = "flex shrink-0 items-center gap-gap";
const PLACES = "flex flex-col";
const GROUP = "flex flex-col";
const PAGE = "flex flex-col grow min-h-0 min-w-0";
const FOOT = "shrink-0 pb-safe";
const COLUMN =
	"relative flex flex-col min-w-0 grow pt-safe overflow-x-hidden overflow-y-auto";
const BANNER_REGION = "flex flex-col";
const NAME = "truncate";
const CLOSE = "ms-auto";
const PEEK = "flex";
const DRAWER = "flex focus-visible:outline-none";
const HEADING =
	"flex items-center gap-gap w-full text-start rounded-row focus-ring-inside";
const ACT = "w-full text-start";
const NAME_ITEM = "inline";
const NAME_GAP = "\u00a0· ";
const PEEK_LEAVE = 300;

/** A group of places under its caption, which folds it; a group the viewer never folded or opened stands open while the current place is in it, and a folded one names its top-level places under its caption, each a link. */
export interface ShellPlainGroup {
	/** The group's caption (a word; truncates), its section's name, which folds it. */
	label: string;
	/** The group's places, constants or a selection that returns the whole tree. */
	places: Datum<readonly PlaceSpec[]>;
}

/** A group of places that follow what its switcher shows: its `label` is its caption, which folds it as any group's, the switcher stands under the caption over the places, folded it names the places of the option its switcher shows, and a switch keeps the viewer on the same place of the new option. */
export interface ShellSwitchedGroup extends Omit<Switcher, "onChange"> {
	/** The places of an option, by its `value`: every option's places follow the same template, so the place at one index is the same place under each. */
	places: (option: string) => readonly PlaceSpec[];
}

/** A section of the sidebar, after the plain places, under its caption: a group, or a switched group whose switcher stands over its places. */
export type ShellGroup = ShellPlainGroup | ShellSwitchedGroup;

/** The frame of a display with no places. */
export interface KioskProps extends Closed {
	/** The route's Panes. */
	children?: ReactNode;
}

/** The app's frame. */
export interface ShellProps extends Closed {
	/** The plain places, in order, over the groups, and the footer places (`end`); the one at the current route is selected. */
	places?: readonly PlaceSpec[];
	/** The sections after the plain places, in order. */
	groups?: readonly ShellGroup[];
	/** A `Banner` over the column, at the page inset. */
	banner?: ReactNode;
	/** What the app is looking at, and what it can switch to. */
	switcher?: Switcher;
	/** A part that stands under the place across the column (a `Dock`, a short Section), at the page inset, whatever the route; without one the Shell draws nothing there. */
	foot?: ReactNode;
	/** The route's Panes, in order: each deeper one a step into what the one before it lists. */
	children?: ReactNode;
}

const holds = (spec: PlaceSpec, route: string | undefined) =>
	flatPlaces([spec]).some((one) => one.route === route);

function placesOf(group: ShellGroup): Datum<readonly PlaceSpec[]> {
	if (!("options" in group)) return group.places;
	const { value, places } = group;
	const of = (one: string | undefined) =>
		one === undefined ? [] : places(one);
	return isSelection(value) ? value.select(of) : of(value);
}

/** A display's frame (a wall screen, a TV): its children alone over the whole viewport, as the page's `main`, with no places and nothing to press. */
export function Kiosk({ children }: KioskProps) {
	return <main className={KIOSK}>{children}</main>;
}

/** The frame, with the route's Panes in a row (the place) on its canvas: the place's Pane, and a record's after it, the place's then at the list width giving way to its floor and the record's taking the rest, a hairline between them, and below `tablet` of the column only the last standing; where the frame is narrower than the split floor the places open as a modal drawer instead of standing beside the column, whatever the pointer. */
export function Shell({
	places = [],
	groups,
	banner,
	switcher,
	foot,
	children,
}: ShellProps) {
	const [fits, fit] = useFits();
	const narrow = !fits;
	const words = useWords();
	const at = useRoute();
	const [openAt, setOpenAt] = useState<string>();
	const [peeking, setPeeking] = useState<HTMLElement | null>(null);
	const [docked, dock] = useDocked();
	const listed = useMemo(() => (groups ?? []).map(placesOf), [groups]);
	const owned = useMemo(
		() => listed.map((one) => (isSelection(one) ? one.or([]) : one)),
		[listed],
	);
	const drawn = useSelections(owned);
	const held = drawn.map((each) => (each.painted ? [] : each.value));
	const plain = places.filter((one) => !one.end);
	const ends = places.filter((one) => one.end);
	const tree = [...plain, ...held.flat(), ...ends];
	const trail = placeTrail(tree, at);
	const { here } = trailEnds(trail);
	const route = here?.route;
	const lockup = useLockup();
	const first = tree.find((spec) => isPage(spec.route));
	const home = first && { label: first.label, href: first.route };
	const close = () => setOpenAt(undefined);
	const lead = leadOf(switcher, lockup);
	const onPlace = narrow ? close : undefined;
	const keep = (index: number, group: ShellSwitchedGroup) => (next: string) => {
		const kept = (held[index] ?? []).findIndex((spec) => holds(spec, route));
		const then = group.places(next);
		const target = [then[kept], ...then].find((one) => isPage(one?.route));
		return target && navigate(target.route);
	};
	const closer = narrow ? (
		<span className={CLOSE}>
			<Button glyph icon="X" label={words.close} onAct={close} />
		</span>
	) : null;
	const flip = docked
		? {
				icon: "PanelLeftClose" as const,
				label: words.hideSidebar,
				onAct: () => dock(false),
			}
		: {
				icon: "PanelLeftOpen" as const,
				label: words.showSidebar,
				onAct: () => dock(true),
			};
	const toggle = narrow ? null : <SidebarAct {...flip} />;
	const sections = (groups ?? []).map((group, index) => (
		<FoldedGroup
			key={group.label}
			label={group.label}
			places={held[index] ?? []}
			route={route}
			trail={trail}
			onPlace={onPlace}
		>
			{"options" in group ? (
				<SwitcherPick switcher={{ ...group, onChange: keep(index, group) }} />
			) : null}
			<GroupPlaces
				label={group.label}
				places={listed[index] ?? []}
				route={route}
				trail={trail}
				onPlace={onPlace}
			/>
		</FoldedGroup>
	));
	const sidebar = (
		<nav
			aria-label={words.places}
			className={cn(SHELL_SIDEBAR, SHELL_INSET, SIDEBAR)}
		>
			{lead || closer ? (
				<div className={cn(SWITCHER_REGION, REGION)}>
					{lead}
					{closer}
				</div>
			) : null}
			<div className={cn(SHELL_PLACES, PLACES)}>
				{plain.length > 0 ? (
					<PlaceTree
						specs={plain}
						label={words.places}
						route={route}
						trail={trail}
						onPlace={onPlace}
					/>
				) : null}
				{sections}
			</div>
			{ends.length > 0 || toggle ? (
				<div className={cn(SHELL_FOOT, GROUP)}>
					{ends.length > 0 ? (
						<PlaceTree
							specs={ends}
							label={words.places}
							route={route}
							trail={trail}
							onPlace={onPlace}
						/>
					) : null}
					{toggle}
				</div>
			) : null}
		</nav>
	);
	const peek = (
		<Popover.Root>
			<Popover.Trigger
				openOnHover
				closeDelay={PEEK_LEAVE}
				nativeButton={false}
				render={<div />}
				tabIndex={-1}
				aria-hidden
				className={SHELL_PEEK_EDGE}
			/>
			<Popover.Portal>
				<Popover.Positioner
					side="inline-end"
					align="start"
					sideOffset={({ anchor }) => -anchor.width}
					positionMethod="fixed"
					collisionAvoidance={{ side: "none", align: "none" }}
					className={SHELL_PEEK_LAYER}
				>
					<Popover.Popup
						ref={setPeeking}
						aria-label={words.places}
						className={cn(PEEK, SHELL_PEEK)}
					>
						<PortalContainer value={peeking}>{sidebar}</PortalContainer>
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	);
	const drawer = (
		<Drawer.Root
			swipeDirection="left"
			open={openAt === at}
			onOpenChange={(next) => {
				if (!next) close();
			}}
		>
			<Drawer.Portal>
				<Drawer.Backdrop className={cn(SCRIM, SHEET_BACKDROP, LAYER_SCRIM)} />
				<Drawer.Viewport className={SHEET_BACKDROP}>
					<Drawer.Popup
						aria-label={words.places}
						className={cn(SHELL_LAYER, SHELL_DRAWER, DRAWER)}
					>
						{sidebar}
					</Drawer.Popup>
				</Drawer.Viewport>
			</Drawer.Portal>
		</Drawer.Root>
	);
	const standing = docked ? sidebar : peek;
	const menu = narrow
		? { icon: "Menu" as const, label: words.places, onAct: () => setOpenAt(at) }
		: undefined;
	const shown = docked ? undefined : flip;
	const column = cn(
		SHELL_COLUMN,
		COLUMN,
		!narrow && docked && SHELL_COLUMN_BESIDE,
	);
	return (
		<ContainerHost>
			<div ref={fit} className={BOX}>
				{narrow ? drawer : standing}
				<div className={column}>
					{banner ? (
						<div className={cn(SHELL_BANNER, BANNER_REGION)}>{banner}</div>
					) : null}
					<ContainerMain className={SHELL_PAGE_FLOOR}>
						<ShellHome value={home}>
							<ShellMenu value={menu ?? shown}>
								<PlaceTrail value={trail}>
									<div className={PAGE}>
										<Panes title={here?.label ?? lockup?.name}>
											{children}
										</Panes>
									</div>
								</PlaceTrail>
							</ShellMenu>
						</ShellHome>
					</ContainerMain>
					{foot ? (
						<div className={cn(SHELL_COLUMN_FOOT, FOOT)}>
							<div className={SHELL_COLUMN_FOOT_INSET}>{foot}</div>
						</div>
					) : null}
				</div>
			</div>
		</ContainerHost>
	);
}

function leadOf(
	switcher: Switcher | undefined,
	lockup: AppLockup | null,
): ReactNode {
	const glyph = lockup ? (
		<img src={lockup.dark ?? lockup.src} alt="" className={SHELL_LOCKUP} />
	) : undefined;
	if (switcher) return <SwitcherPick switcher={switcher} glyph={glyph} />;
	if (!lockup) return null;
	return (
		<span className={cn(placeRow(), NAV_ROW_BOX)}>
			<span className={placeGlyph()}>{glyph}</span>
			<span
				className={cn(
					text({ role: "body" }),
					textStrong({ role: "body" }),
					NAME,
				)}
			>
				{lockup.name}
			</span>
		</span>
	);
}

function SidebarAct(props: {
	icon: "PanelLeftClose" | "PanelLeftOpen";
	label: string;
	onAct: () => void;
}) {
	return (
		<button
			type="button"
			onClick={props.onAct}
			className={cn(placeRow(), NAV_ROW_BOX, PRESS_WASH, ACT)}
		>
			<span className={placeGlyph()}>
				<Icon name={props.icon} />
			</span>
			<span className={placeLabel()}>{props.label}</span>
		</button>
	);
}

function FoldedGroup(props: {
	label: string;
	places: readonly PlaceSpec[];
	route: string | undefined;
	trail: readonly PlaceSpec[];
	onPlace?: () => void;
	children: ReactNode;
}) {
	const { label, places, route, trail, onPlace, children } = props;
	const current = places.some((spec) => holds(spec, route));
	const id = useId();
	const { chosen, choose } = useFolds();
	const key = `group:${label}`;
	const open = chosen[key] ?? current;
	const names =
		places.length > 0 ? (
			<ul className={cn(text({ role: "meta" }), SHELL_GROUP_NAMES)}>
				{places.map((spec, at) => (
					<li key={spec.route} className={NAME_ITEM}>
						{at > 0 ? <span aria-hidden>{NAME_GAP}</span> : null}
						<a
							href={spec.route}
							aria-current={placeCurrent(
								spec.route === route,
								onTrail(trail, spec.route),
							)}
							onClick={(event) => {
								if (!isPage(spec.route)) {
									event.preventDefault();
									choose(key, true);
									choose(spec.route, true);
									return;
								}
								follow(event);
								onPlace?.();
							}}
							className={SHELL_GROUP_NAME}
						>
							{spec.label}
						</a>
					</li>
				))}
			</ul>
		) : null;
	return (
		<section aria-labelledby={id} className={GROUP}>
			<button
				id={id}
				type="button"
				aria-expanded={open}
				onClick={() => choose(key, !open)}
				className={cn(text({ role: "caption" }), SHELL_GROUP_LABEL, HEADING)}
			>
				<span className={NAME}>{label}</span>
				<span aria-hidden>
					<Turn name="ChevronDown" turned={!open} by="quarter" />
				</span>
			</button>
			{open ? children : names}
		</section>
	);
}

const PAINTED_PLACES = Array.from({ length: PAINT_ROWS }, (_, at) => at);

function GroupPlaces(props: {
	label: string;
	places: Datum<readonly PlaceSpec[]>;
	route: string | undefined;
	trail: readonly PlaceSpec[];
	onPlace?: () => void;
}) {
	const { label, route, trail, onPlace } = props;
	const [drawn] = useSelections([props.places] as const);
	const frame = useFrame(isSelection(props.places) ? props.places : undefined);
	const waits = paints(drawn);
	const specs = drawn.painted ? [] : drawn.value;
	const ended = isEnded(frame.shape);
	if (!(waits || ended) && specs.length === 0) return null;
	const places = waits ? (
		PAINTED_PLACES.map((at) => <PaintedPlace key={`painted:${at}`} at={at} />)
	) : (
		<PlaceTree
			specs={specs}
			label={label}
			route={route}
			trail={trail}
			onPlace={onPlace}
		/>
	);
	return (
		<FrameHolds holds={frame.held}>
			<div className={GROUP} aria-busy={(waits && frame.holds) || undefined}>
				{ended ? <FrameBody frame={frame} fit="part" /> : places}
			</div>
		</FrameHolds>
	);
}

function PaintedPlace({ at }: { at: number }) {
	return (
		<span inert aria-hidden className={cn(placeRow(), NAV_ROW_BOX)}>
			<span className={placeGlyph()}>
				<span className={cn(PAINT_BOX, "*:invisible")}>
					<Icon name="Square" />
				</span>
			</span>
			<span className={cn(text({ role: "body" }), LABEL)}>
				<Painted role="phrase" at={at} />
			</span>
		</span>
	);
}
