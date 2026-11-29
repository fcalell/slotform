import { Dialog } from "@base-ui/react/dialog";
import { cn } from "@slotform/ui-core/cn";
import type {
	GroupSpec,
	IconName,
	PlaceSpec,
} from "@slotform/ui-core/descriptors";
import { BACK_GLYPH } from "@slotform/ui-core/list-state";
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
import { LAYER_CARD, text } from "@slotform/ui-core/roster/shared";
import {
	placeRow,
	placeRowGlyph,
	SHELL_BANNER,
	SHELL_COLUMN,
	SHELL_COLUMN_AT,
	SHELL_COLUMN_FLOAT,
	SHELL_COLUMN_MOTION,
	SHELL_CONTAINER,
	SHELL_FOOT,
	SHELL_GROUP_LABEL,
	SHELL_INSET,
	SHELL_LAYER,
	SHELL_LOCKUP,
	SHELL_PAGE_SLIDE,
	SHELL_PLACES,
	SHELL_RAIL,
	SHELL_RAIL_ENTRY,
	SHELL_RAIL_GLYPH,
	SHELL_RAIL_MOTION,
	SHELL_RAIL_PANEL,
	SHELL_RAIL_REGION,
	SHELL_SIDEBAR,
	SHELL_SIDEBAR_REGION,
	SWITCHER_REGION,
	SWITCHER_ROOM,
} from "@slotform/ui-core/roster/shell";
import { textStrong } from "@slotform/ui-core/roster/text";
import { flatPlaces, placeTrail, trailEnds } from "@slotform/ui-core/route";
import { type ReactNode, type Ref, useMemo, useState } from "react";
import { Icon } from "../../atoms/icon/index.tsx";
import type { Closed } from "../../lib/closed.ts";
import { PlaceTrail, ShellMenu } from "../../lib/container.ts";
import { useDocked } from "../../lib/folds.ts";
import { type AppLockup, useLockup } from "../../lib/lockup.tsx";
import { useTouch } from "../../lib/media.ts";
import { isRoute, useRoute } from "../../lib/navigate.ts";
import { PAINT_BOX, Painted } from "../../lib/paint.tsx";
import { FrameBody } from "../../lib/read.tsx";
import { Button } from "../button/index.tsx";
import { ContainerHost, ContainerMain } from "./host.tsx";
import { Panes } from "./panes.tsx";
import { usePreview } from "./preview.ts";
import { GroupRow, RailEntry } from "./rail.tsx";
import { GLYPH, LABEL, ROW_BOX } from "./row.ts";
import { type Switcher, SwitcherPick } from "./switcher.tsx";
import { PlaceTree } from "./tree.tsx";

export { Panes };

const BOX = "flex h-dvh overflow-hidden";
const SIDEBAR = "relative flex flex-col shrink-0 min-h-0";
const REGION = "flex shrink-0 items-center gap-gap";
const PLACES = "flex flex-col";
const GROUP = "flex flex-col";
const SPLIT = "relative flex shrink-0 min-h-0";
const RAIL_ENTRIES = "flex flex-col gap-gap grow min-h-0 overflow-y-auto";
const RAIL_HIT = "pointer-events-auto";
const COLUMN_BODY = "flex flex-col min-h-0";
const PAGE = "flex flex-col grow min-h-0 min-w-0";
const FOOT = "shrink-0";
const RAIL_FOOT = "flex flex-col gap-gap shrink-0 pt-gap";
const BACK = "flex items-center gap-gap";
const COLUMN = "relative flex flex-col min-w-0 grow pt-safe";
const BANNER_REGION = "flex flex-col";
const NAME = "truncate";
const LAYER = "fixed inset-0 z-(--layer-sheet) flex flex-col";
const CLOSE = "ms-auto";

/** A group of places the sidebar names: its label (beside its icon on the docked or open rail, and the heading of its places on the touch layer), its icon (its entry on the rail), its switcher when it is a scope, and its places when a read gives them. */
export interface ShellGroup extends Omit<GroupSpec, "switcher"> {
	/** The scope the group's places follow: it leads the group's column level with the app's switcher, and on the touch layer it stands under the heading. */
	switcher?: Switcher;
	/** The group's places, constants or a selection: the group stands where it stands in `groups`, whose order is the rail's: before the first plain group of places whose group `groups` lists after it, else after the plain ones. */
	places?: Datum<readonly PlaceSpec[]>;
}

/** The app's frame. */
export interface ShellProps extends Closed {
	/** The places, in order; the one at the current route is selected. */
	places: readonly PlaceSpec[];
	/** The groups, in the rail's order: every group a place names, which a place naming one `groups` does not list throws for, and the ones that carry a switcher or a read of their own (a group of its own stands before the plain group listed after it). */
	groups?: readonly ShellGroup[];
	/** A `Banner` over the column, at the page inset. */
	banner?: ReactNode;
	/** What the app is looking at, and what it can switch to. */
	switcher?: Switcher;
	/** A part that stands under the place across the column (a `Dock`), whatever the route; without one the Shell draws nothing there. */
	foot?: ReactNode;
	/** The route's Panes, in order: each deeper one a step into what the one before it lists. */
	children?: ReactNode;
}

/** The frame, with the route's Panes in a row (the place) on its canvas: the place's Pane, and a record's after it, the place's then at the list width giving way to its floor and the record's taking the rest, a hairline between them, and below `tablet` of the column only the last standing. */
export function Shell({
	places,
	groups,
	banner,
	switcher,
	foot,
	children,
}: ShellProps) {
	const touch = useTouch();
	const words = useWords();
	const at = useRoute();
	const [openAt, setOpenAt] = useState<string>();
	const open = openAt === at;
	const owned = useMemo(
		() =>
			(groups ?? []).map((group) =>
				isSelection(group.places) ? group.places.or([]) : (group.places ?? []),
			),
		[groups],
	);
	const drawn = useSelections(owned);
	const grouped = drawn.flatMap((each) => (each.painted ? [] : each.value));
	const spec = [...places, ...grouped];
	const trail = placeTrail(spec, at);
	const { here } = trailEnds(trail);
	const route = here?.route;
	const lockup = useLockup();
	const first = places.find((spec) => isRoute(spec.route));
	const home = first && { label: first.label, href: first.route };
	const close = () => setOpenAt(undefined);
	const lead = leadOf(switcher, lockup);
	const rows = groupsOf(places, groups);
	const railed = (groups?.length ?? 0) > 0 || places.some((one) => one.group);
	const entries = railed ? rail(rows, groups) : [];
	const ends = places.filter((one) => one.end);
	const owner = railed ? ownerOf(places, groups, drawn, route) : undefined;
	const [docked, dock] = useDocked();
	const firstOf = (entry: Entry) => {
		const first = entry.groups[0];
		const at = (groups ?? []).findIndex((one) => one.label === first?.group);
		const read = first?.read ? drawn[at] : undefined;
		const specs = read
			? read.painted
				? []
				: read.value
			: (first?.places ?? []);
		return specs.find((one) => isRoute(one.route))?.route;
	};
	const [slide, setSlide] = useState<"dock" | "fold">();
	const preview = usePreview({
		at,
		docked,
		owner,
		entries: entries.map((one) => one.key),
	});
	const shown = entries.find((one) => one.key === preview.shown);
	const held = entries.find((one) => one.key === preview.held);
	const expanded = docked || shown !== undefined ? "" : undefined;
	const [viewed, setViewed] = useState<string>();
	const viewing = entries.find((one) => one.key === viewed);
	const common = {
		route,
		trail,
		onPlace: touch ? close : undefined,
	};
	const closer = touch ? (
		<span className={CLOSE}>
			<Button glyph icon="X" label={words.close} onAct={close} />
		</span>
	) : undefined;
	const plain = (
		<PlacesBody lead={lead} ends={ends} end={closer} {...common}>
			<Groups rows={rows} {...common} />
		</PlacesBody>
	);
	const listed = (
		<PlacesBody lead={lead} ends={ends} end={closer} {...common}>
			{viewing === undefined ? (
				<div className={cn(SHELL_PLACES, PLACES)}>
					{entries.map((one) => (
						<GroupRow
							key={one.key}
							icon={one.icon}
							label={one.label}
							current={one.key === owner}
							onPress={() => setViewed(one.key)}
						/>
					))}
				</div>
			) : (
				<>
					<div className={BACK}>
						<Button
							glyph
							icon={BACK_GLYPH}
							label={words.back}
							onAct={() => setViewed(undefined)}
						/>
						{viewing.group === undefined ? null : (
							<Heading label={viewing.label} />
						)}
					</div>
					{viewing.switcher ? (
						<SwitcherPick switcher={viewing.switcher} />
					) : null}
					<Groups rows={viewing.groups} {...common} />
				</>
			)}
		</PlacesBody>
	);
	const current = owner ?? entries[0]?.key;
	const railLead = railed
		? leadOf(switcher, lockup, (wait) => {
				if (current !== undefined) preview.point(current, wait);
			})
		: null;
	const led = railLead !== null || entries.some((one) => one.switcher);
	const named = expanded === undefined;
	const railing = (
		<nav
			aria-label={words.places}
			className={cn(SPLIT, docked ? SHELL_SIDEBAR_REGION : SHELL_RAIL_REGION)}
			{...preview.nav}
		>
			<div className={SHELL_RAIL_PANEL}>
				<div
					data-expanded={expanded}
					className={cn(
						SHELL_RAIL,
						SHELL_INSET,
						SIDEBAR,
						SHELL_RAIL_MOTION,
						RAIL_HIT,
						railLead === null && led && SWITCHER_ROOM,
					)}
				>
					{railLead === null ? null : (
						<div className={cn(SWITCHER_REGION, REGION)}>{railLead}</div>
					)}
					<div className={RAIL_ENTRIES}>
						{entries.map((one) => (
							<RailEntry
								key={one.key}
								icon={one.icon}
								label={one.label}
								current={one.key === owner ? "true" : undefined}
								shown={one === shown}
								href={firstOf(one)}
								onExpand={(wait) => preview.point(one.key, wait)}
								onLeave={preview.hold}
							/>
						))}
					</div>
					<div className={RAIL_FOOT}>
						{ends.map((one) => (
							<RailEntry
								key={one.route}
								icon={one.icon}
								label={one.label}
								current={one.route === route ? "page" : undefined}
								href={one.route}
								named={named}
								onExpand={preview.hold}
							/>
						))}
						<RailEntry
							icon={docked ? "PanelLeftClose" : "PanelLeftOpen"}
							label={docked ? words.foldSidebar : words.dockSidebar}
							named={named}
							onExpand={preview.hold}
							onPress={() => {
								if (docked) preview.back();
								setSlide(docked ? "fold" : "dock");
								dock(!docked);
							}}
						/>
					</div>
				</div>
				{held ? (
					<div
						data-expanded={expanded}
						className={cn(
							SHELL_SIDEBAR,
							SHELL_INSET,
							SHELL_COLUMN_AT,
							COLUMN_BODY,
							SHELL_COLUMN_MOTION,
							!docked && SHELL_COLUMN_FLOAT,
							!held.switcher && led && SWITCHER_ROOM,
						)}
						onPointerEnter={preview.column.onPointerEnter}
					>
						{held.switcher ? (
							<div className={cn(SWITCHER_REGION, REGION)}>
								<SwitcherPick switcher={held.switcher} />
							</div>
						) : null}
						<Groups
							ref={preview.column.places}
							rows={held.groups}
							{...common}
						/>
					</div>
				) : null}
			</div>
		</nav>
	);
	const body = railed ? listed : plain;
	const sidebar = touch ? null : railed ? (
		railing
	) : (
		<nav
			aria-label={words.places}
			className={cn(SHELL_SIDEBAR, SHELL_INSET, SIDEBAR)}
		>
			{body}
		</nav>
	);
	const layer = touch ? (
		<Dialog.Root
			open={open}
			onOpenChange={(next) => {
				if (!next) close();
			}}
			modal
		>
			<Dialog.Portal>
				<Dialog.Popup
					aria-label={words.places}
					className={cn(SHELL_LAYER, LAYER, LAYER_CARD)}
				>
					<nav
						aria-label={words.places}
						className={cn(SHELL_INSET, SIDEBAR, "grow")}
					>
						{body}
					</nav>
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	) : null;
	const menu = touch
		? {
				icon: "Menu" as const,
				label: words.places,
				onAct: () => {
					setOpenAt(at);
					setViewed(undefined);
				},
			}
		: undefined;
	return (
		<ContainerHost>
			<div
				data-slide={slide}
				className={cn(BOX, SHELL_CONTAINER)}
				onAnimationEnd={(event) => {
					if (event.animationName === "page-slide") setSlide(undefined);
				}}
			>
				{sidebar}
				<div className={cn(SHELL_COLUMN, COLUMN)}>
					{banner ? (
						<div className={cn(SHELL_BANNER, BANNER_REGION, SHELL_PAGE_SLIDE)}>
							{banner}
						</div>
					) : null}
					<ContainerMain>
						<ShellHome value={home}>
							<ShellMenu value={menu}>
								<PlaceTrail value={trail}>
									<div className={cn(PAGE, SHELL_PAGE_SLIDE)}>
										<Panes title={here?.label ?? lockup?.name}>
											{children}
										</Panes>
									</div>
								</PlaceTrail>
							</ShellMenu>
						</ShellHome>
					</ContainerMain>
					{foot ? (
						<div className={cn(FOOT, SHELL_PAGE_SLIDE)}>{foot}</div>
					) : null}
					{layer}
				</div>
			</div>
		</ContainerHost>
	);
}

function leadOf(
	switcher: Switcher | undefined,
	lockup: AppLockup | null,
	onRail?: (wait: boolean) => void,
): ReactNode {
	const rail = onRail !== undefined;
	const glyph = lockup ? (
		<img src={lockup.dark ?? lockup.src} alt="" className={SHELL_LOCKUP} />
	) : undefined;
	if (switcher)
		return <SwitcherPick switcher={switcher} glyph={glyph} onExpand={onRail} />;
	if (!lockup) return null;
	return (
		<span className={cn(placeRow(), ROW_BOX, rail && SHELL_RAIL_ENTRY)}>
			<span className={cn(placeRowGlyph(), GLYPH, rail && SHELL_RAIL_GLYPH)}>
				{glyph}
			</span>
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

function PlacesBody(props: {
	lead?: ReactNode;
	ends: readonly PlaceSpec[];
	route: string | undefined;
	trail: readonly PlaceSpec[];
	end?: ReactNode;
	onPlace?: () => void;
	children?: ReactNode;
}) {
	const { lead, ends, route, trail, end, onPlace, children } = props;
	const words = useWords();
	return (
		<>
			{lead || end ? (
				<div className={cn(SWITCHER_REGION, REGION)}>
					{lead}
					{end}
				</div>
			) : null}
			{children}
			{ends.length > 0 ? (
				<div className={cn(SHELL_FOOT, GROUP)}>
					<PlaceTree
						specs={ends}
						label={words.places}
						route={route}
						trail={trail}
						onPlace={onPlace}
					/>
				</div>
			) : null}
		</>
	);
}

function Groups(props: {
	ref?: Ref<HTMLDivElement>;
	rows: readonly Group[];
	route: string | undefined;
	trail: readonly PlaceSpec[];
	onPlace?: () => void;
}) {
	const { ref, rows, route, trail, onPlace } = props;
	return (
		<div ref={ref} className={cn(SHELL_PLACES, PLACES)}>
			{rows.map((one) => (
				<GroupPlaces
					key={one.key}
					label={one.group}
					places={one.read ?? one.places}
					route={route}
					trail={trail}
					onPlace={onPlace}
				/>
			))}
		</div>
	);
}

function Heading({ label }: { label: string }) {
	return (
		<span className={cn(text({ role: "caption" }), SHELL_GROUP_LABEL)}>
			{label}
		</span>
	);
}

type Group = {
	key: string;
	group?: string;
	name: string;
	icon: IconName;
	places: PlaceSpec[];
	read?: Datum<readonly PlaceSpec[]>;
};

function groupsOf(
	places: readonly PlaceSpec[],
	groups: readonly ShellGroup[] | undefined,
) {
	const out: Group[] = [];
	const listed = groups ?? [];
	for (const spec of places) {
		if (spec.end) continue;
		const last = out.at(-1);
		if (last && last.group === spec.group) {
			last.places.push(spec);
			continue;
		}
		const group = listed.find((one) => one.label === spec.group);
		if (spec.group !== undefined && !group)
			throw new Error(
				`Shell: the group "${spec.group}" of the place "${spec.label}" is not in \`groups\``,
			);
		out.push({
			key: spec.route,
			group: spec.group,
			name: group?.label ?? spec.label,
			icon: group?.icon ?? spec.icon,
			places: [spec],
		});
	}
	listed.forEach((spec, at) => {
		if (!spec.places) return;
		const after = listed.slice(at + 1).map((one) => one.label);
		const before = out.findIndex(
			(one) => one.group !== undefined && after.includes(one.group),
		);
		out.splice(before < 0 ? out.length : before, 0, {
			key: `group:${spec.label}`,
			group: spec.label,
			name: spec.label,
			icon: spec.icon,
			places: [],
			read: spec.places,
		});
	});
	return out;
}

interface Entry {
	key: string;
	group: string | undefined;
	label: string;
	icon: IconName;
	switcher: Switcher | undefined;
	groups: Group[];
}

const UNGROUPED = "";
const entryKey = (group: string | undefined) =>
	group === undefined ? UNGROUPED : `group:${group}`;

function rail(
	rows: readonly Group[],
	groups: readonly ShellGroup[] | undefined,
): Entry[] {
	const out: Entry[] = [];
	for (const each of rows) {
		let entry = out.find((one) => one.group === each.group);
		if (!entry) {
			entry = {
				key: entryKey(each.group),
				group: each.group,
				label: each.name,
				icon: each.icon,
				switcher: groups?.find((one) => one.label === each.group)?.switcher,
				groups: [],
			};
			out.push(entry);
		}
		entry.groups.push(each);
	}
	return [
		...out.filter((one) => one.group === undefined),
		...out.filter((one) => one.group !== undefined),
	];
}

function ownerOf(
	places: readonly PlaceSpec[],
	groups: readonly ShellGroup[] | undefined,
	drawn: readonly (
		| { painted: true }
		| { painted: false; value: readonly PlaceSpec[] }
	)[],
	route: string | undefined,
): string | undefined {
	const holds = (specs: readonly PlaceSpec[]) =>
		flatPlaces(specs).some((one) => one.route === route);
	const own = places.find((one) => !one.end && holds([one]));
	if (own) return entryKey(own.group);
	const read = drawn.findIndex((each) => !each.painted && holds(each.value));
	const group = groups?.[read]?.label;
	return group === undefined ? undefined : entryKey(group);
}

const PAINTED_PLACES = Array.from({ length: PAINT_ROWS }, (_, at) => at);

function GroupPlaces(props: {
	label: string | undefined;
	places: Datum<readonly PlaceSpec[]>;
	route: string | undefined;
	trail: readonly PlaceSpec[];
	onPlace?: () => void;
}) {
	const { label, route, trail, onPlace } = props;
	const words = useWords();
	const [drawn] = useSelections([props.places] as const);
	const frame = useFrame(isSelection(props.places) ? props.places : undefined);
	const waits = paints(drawn);
	const specs = drawn.painted ? [] : drawn.value;
	const ended = isEnded(frame.shape);
	if (!(waits || ended) && specs.length === 0) return null;
	return (
		<FrameHolds holds={frame.held}>
			<div className={GROUP} aria-busy={(waits && frame.holds) || undefined}>
				{ended ? (
					<FrameBody frame={frame} fit="part" />
				) : waits ? (
					PAINTED_PLACES.map((at) => (
						<PaintedPlace key={`painted:${at}`} at={at} />
					))
				) : (
					<PlaceTree
						specs={specs}
						label={label ?? words.places}
						route={route}
						trail={trail}
						onPlace={onPlace}
					/>
				)}
			</div>
		</FrameHolds>
	);
}

function PaintedPlace({ at }: { at: number }) {
	return (
		<span inert aria-hidden className={cn(placeRow(), ROW_BOX)}>
			<span className={cn(placeRowGlyph(), GLYPH)}>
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
