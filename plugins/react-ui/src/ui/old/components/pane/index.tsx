import { cn } from "@slotform/ui-core/cn";
import type { IconLinkAct, Run } from "@slotform/ui-core/descriptors";
import type { Mutation } from "@slotform/ui-core/form";
import {
	FrameHolds,
	hasBody,
	useFrame,
	usePainted,
	useSelections,
} from "@slotform/ui-core/react/read";
import {
	type Datum,
	isEnded,
	NO_HOLDS,
	paints,
	type Selection,
} from "@slotform/ui-core/read";
import {
	FOOT_DOCKED,
	PAGE_BODY,
	PAGE_BODY_OVER_FOOT,
	PAGE_BODY_UNDER_FLOAT,
	PAGE_BODY_UNDER_TOAST,
	PAGE_FLOAT,
	PAGE_FLOAT_ACT,
	PAGE_INSPECTOR,
	PAGE_INTRO,
	ROWS_MEASURED,
} from "@slotform/ui-core/roster/pane";
import { SCROLL_Y, text } from "@slotform/ui-core/roster/shared";
import { type TrailPart, trailEnds } from "@slotform/ui-core/route";
import {
	type ReactNode,
	use,
	useCallback,
	useId,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import type { Closed } from "../../../lib/closed.ts";
import {
	BackRoute,
	InPane,
	PageTitle,
	PanesContainer,
	PlaceTrail,
	useFootRegion,
} from "../../../lib/container.ts";
import type { Empty } from "../../../lib/empty.tsx";
import { HeadingContext } from "../../../lib/heading.ts";
import { widthOf } from "../../../lib/measure.ts";
import { useParentRoute, useReturnRoute } from "../../../lib/navigate.ts";
import { useOriginKept } from "../../../lib/origin.ts";
import { Painted } from "../../../lib/paint.tsx";
import { busyOf, FrameBody, stillOf } from "../../../lib/read.tsx";
import { useScrolls } from "../../../lib/scrolls.ts";
import { Scroller, useScroller } from "../../../lib/window.tsx";
import { Button } from "../button/index.tsx";
import { ItemHeaderBase, type ItemHeaderParts } from "../item-header/base.tsx";
import { DockedSheet } from "../sheet/docked.tsx";
import { useSheetTask } from "../sheet/form.tsx";
import type { SheetProps } from "../sheet/index.tsx";
import { HeldSheet } from "../sheet/task.tsx";
import { type PaneBar, PaneHead } from "./head.tsx";

const PANE =
	"@container/page group/pane flex flex-col min-h-0 grow basis-0 min-w-0";
const BODY = `grow min-h-0 ${SCROLL_Y}`;
const GRID = "auto-rows-max content-start";
const FLEX = "flex flex-col";
const MEASURED =
	"*:max-w-(--body-measure) [&>[data-measure]]:max-w-reading [&>[data-wide]]:max-w-none [&>:has([data-wide])]:max-w-none [&>[data-thread]]:max-w-none";
const STAGE = "flex grow min-h-0 min-w-0 [--docks:1]";
const STAGE_TWO = "[--docks:2]";
const REGION =
	"flex flex-col grow basis-0 min-h-0 min-w-0 [--body-measure:var(--container-reading)]";
const INSPECTOR =
	"flex flex-col shrink-0 min-h-0 w-sheet max-w-[calc((100%-var(--container-region-min))/var(--docks))] [--sheet-column:none]";
const NO_SHEET = { open: false, title: "", onClose: () => undefined };
const NO_REGION = { height: 0, chrome: 0, logFloor: 0 };
const ALONE = "group-last-of-type/pane:[--body-measure:100%]";
const DOCKED =
	"flex flex-col items-center shrink-0 empty:hidden [anchor-name:--docked-foot]";
const FLOAT_ANCHOR = "relative h-0 shrink-0 hidden place-max-tablet:block";
const FLOAT = "absolute bottom-0 end-0 flex";
const FLOAT_ACT = "flex";
const FOOT_WIDE = "has-[[data-wide]]:[--foot-column:100%]";

export type { RecordFact } from "@slotform/ui-core/descriptors";

/** A record's head in its Pane: the parts of the head under the bar (a heading of its own, the facts, the description, the image). */
export type RecordHead<V extends string | null = string> = ItemHeaderParts<V>;

type PaneKindProps<V extends string | null> =
	| {
			/** Not given with `record`: the place's own Pane is titled by the place. */
			title?: never;
			/** Not given with `title`. */
			record?: undefined;
			/** Not given without `record`. */
			expand?: never;
			/** What the place holds, a sentence drawn at the top of the body in the meta ink at the reading measure. */
			description?: Datum<string>;
	  }
	| {
			/** The record's name, in the bar (a short phrase). */
			title: Datum<Run>;
			/** The parts of the record's head under the bar, given with `title`. */
			record: RecordHead<V>;
			/** Not given with `record`: the record's head holds its description. */
			description?: never;
			/** The record's bar leads its acts with Expand, which folds the place's Pane away so the record takes the Panes, and Collapse, which brings it back: for a record that wants the width (a Canvas, a wide Table). */
			expand?: boolean;
	  };

interface PaneBase<P extends Mutation> extends Closed, PaneBar {
	/** The sentence the Pane's page says when its read answers not found, in place of the one `noun` words (a sentence, ending in a full stop). */
	missing?: string;
	/** The place's one act that floats over the bottom end of the body where the Pane stands alone below `tablet`: the way to what stands beside it on a wider screen. */
	float?: IconLinkAct;
	/** What docks at the Pane's foot, the body scrolling under it: a `Table`'s chosen bar, or a `Thread`'s composer. */
	foot?: ReactNode;
	/** A task over the foot: while it is `open` the sheet docks there in the foot's place. Over a `fill` body it is an inspector instead: docked at the end beside the workspace, which stays interactive, where the Pane is wide enough for both, and otherwise the modal `Sheet`; crossing between the two keeps its edits, its pending act and the field the viewer is in. */
	sheet?: SheetProps<P>;
	/** A companion beside a `fill` body, such as a conversation about what the body shows: docked at the end beside the workspace and before the `sheet` where the Pane is wide enough, and otherwise the modal `Sheet`. It opens and closes on its own, apart from the `sheet`. */
	aside?: SheetProps;
	/** The body's one child is a filler (a `Thread` or a `Canvas`) that takes the body's free height; without it the body is the two-column grid every Section's definition rows align to. */
	fill?: boolean;
	/** The Pane's sections, a sections gap apart; none stand while the `read` is empty and the Pane declares an `empty`. */
	children?: ReactNode;
}

/** A column of a `Panes`: the place's own, or a record's (`title` and `record` given together). `empty` belongs to the `read` it answers for, so a Pane given one without the other does not type-check. */
export type PaneProps<
	V extends string | null = string,
	P extends Mutation = Mutation,
> = PaneBase<P> &
	PaneKindProps<V> &
	(
		| {
				/** Not given with `empty`. */
				read?: undefined;
				/** Not given without a `read`. */
				empty?: never;
		  }
		| {
				/** What the Pane's page holds, read once for the frame: while it waits the loaded tree paints, its failure and a missing record fill the page in place of the body, and an empty selection draws `empty`, which only a Pane that declares one replaces its body with. */
				read: Selection<unknown>;
				/** What the page says when the `read` is empty: this stands in place of the body, centred in what the body leaves. */
				empty?: Empty;
		  }
	);

/** A column of a Panes, of two kinds, one of each at most: the place's own Pane, titled by the place's name, and a record's after it, titled by the record's name (the Panes throws on a second of a kind, so a record linked from a record opens in its own place). */
export function Pane<
	V extends string | null = string,
	P extends Mutation = Mutation,
>({
	title: name,
	record,
	expand,
	description,
	noun,
	missing,
	acts,
	more,
	context,
	state,
	float,
	foot,
	sheet,
	aside,
	read,
	empty,
	fill,
	children,
}: PaneProps<V, P>) {
	const titleId = useId();
	const place = use(PanesContainer);
	const kind = record === undefined ? "place" : "record";
	useLayoutEffect(() => place?.stand(kind), [place?.stand, kind]);
	const title = name ?? place?.name ?? "";
	const trail = use(PlaceTrail);
	const { above, here: current } = trailEnds(trail);
	const here: TrailPart = {
		label: place?.name ?? "",
		route: current?.route,
	};
	const within = record ? here : undefined;
	const parent = useParentRoute();
	const returns = useReturnRoute();
	const toward = record ? returns : parent;
	const [expanded, setExpanded] = useState(false);
	const held = useFrame(read);
	const frame =
		held.shape === "empty" && empty === undefined
			? { ...held, shape: "ready" as const }
			: held;
	const filler = usePainted([title]);
	const body = useRef<HTMLDivElement | null>(null);
	const scroll = useScroller(body);
	useScrolls(scroll.node);
	const section = useRef<HTMLElement | null>(null);
	useOriginKept(section, scroll.node, kind === "place");
	const dock = useRef<HTMLDivElement | null>(null);
	const [page, setPage] = useState<HTMLElement | null>(null);
	const placed = useCallback((node: HTMLElement | null) => {
		section.current = node;
		setPage(node);
	}, []);
	const columns = useColumns(page);
	const inspected = useSheetTask<P, SheetProps<P>>(
		sheet ?? NO_SHEET,
		[sheet?.read],
		true,
	);
	const inspects = fill === true && sheet !== undefined;
	const inspector = sheet && { ...sheet, ...inspected.shown, open: sheet.open };
	const task = inspector?.open && !inspects ? inspector : undefined;
	const companion = useSheetTask<Mutation, SheetProps>(
		aside ?? NO_SHEET,
		[aside?.read],
		true,
	);
	const accompanies = fill === true && aside !== undefined;
	const besides = aside && { ...aside, ...companion.shown, open: aside.open };
	const companionDocks = columns >= 2;
	const alongside =
		accompanies && companionDocks && besides?.open ? besides : undefined;
	const inspectorDocks = columns >= (alongside ? 3 : 2);
	const beside =
		inspects && inspectorDocks && inspector?.open ? inspector : undefined;
	const region = useFootRegion(task !== undefined, dock, body);
	const docked = task ? (
		<DockedSheet {...task} task={inspected} region={region.value} />
	) : (
		foot
	);
	const footed = Boolean(docked);
	const flexed =
		fill === true || isEnded(frame.shape) || frame.shape === "empty";
	const named = filler ? undefined : titleId;
	const head = record ? (
		<ItemHeaderBase
			title={record.title}
			facts={record.facts}
			description={record.description}
			image={record.image}
		/>
	) : (
		description !== undefined && <PlaceIntro description={description} />
	);
	const content = head ? (
		<>
			{head}
			{children}
		</>
	) : (
		children
	);
	const bodied = hasBody(frame, content);
	return (
		<BackRoute value={toward}>
			<InPane value>
				<PageTitle value={named}>
					<HeadingContext value={3}>
						<section
							ref={placed}
							style={
								alongside || beside
									? {
											minWidth: `calc(var(--container-region-min) * ${alongside && beside ? 3 : 2})`,
										}
									: undefined
							}
							aria-labelledby={named}
							aria-busy={busyOf(frame)}
							data-still={stillOf(frame)}
							data-page=""
							data-expanded={expanded ? "" : undefined}
							data-standing={record && toward === undefined ? "" : undefined}
							data-fill={fill ? "" : undefined}
							className={PANE}
						>
							<PaneHead
								trail={above}
								within={within}
								titleId={titleId}
								title={title}
								back={record ? toward : undefined}
								expand={
									expand
										? { expanded, onAct: () => setExpanded((was) => !was) }
										: undefined
								}
								acts={acts}
								more={more}
								context={context}
								state={state}
								frame={frame}
								noun={noun}
							/>
							{bodied || footed || beside || alongside ? (
								<div className={cn(STAGE, alongside && beside && STAGE_TWO)}>
									{bodied || footed ? (
										<div
											ref={footed ? region.ref : undefined}
											className={cn(
												REGION,
												kind === "place" && ALONE,
												FOOT_WIDE,
											)}
										>
											{bodied ? (
												<div
													ref={scroll.ref}
													className={cn(
														PAGE_BODY,
														flexed ? FLEX : [ROWS_MEASURED, GRID],
														BODY,
														MEASURED,
														footed
															? PAGE_BODY_OVER_FOOT
															: PAGE_BODY_UNDER_TOAST,
														float && PAGE_BODY_UNDER_FLOAT,
													)}
												>
													<Scroller value={scroll}>
														{frame.shape === "empty" ? head : null}
														<FrameBody
															frame={frame}
															empty={empty}
															noun={noun}
															missing={missing}
															headed
														>
															{content}
														</FrameBody>
													</Scroller>
												</div>
											) : null}
											{bodied && float ? (
												<div className={FLOAT_ANCHOR}>
													<div
														className={cn(
															FLOAT,
															PAGE_FLOAT,
															!footed && PAGE_BODY_UNDER_TOAST,
														)}
													>
														<span className={cn(FLOAT_ACT, PAGE_FLOAT_ACT)}>
															<Button act="primary" {...float} />
														</span>
													</div>
												</div>
											) : null}
											{footed ? (
												<div ref={dock} className={cn(FOOT_DOCKED, DOCKED)}>
													<FrameHolds holds={NO_HOLDS}>{docked}</FrameHolds>
												</div>
											) : null}
										</div>
									) : null}
									{alongside ? (
										<aside className={cn(PAGE_INSPECTOR, INSPECTOR)}>
											<FrameHolds holds={NO_HOLDS}>
												<DockedSheet
													{...alongside}
													task={companion}
													region={NO_REGION}
												/>
											</FrameHolds>
										</aside>
									) : null}
									{beside ? (
										<aside className={cn(PAGE_INSPECTOR, INSPECTOR)}>
											<FrameHolds holds={NO_HOLDS}>
												<DockedSheet
													{...beside}
													task={inspected}
													region={NO_REGION}
												/>
											</FrameHolds>
										</aside>
									) : null}
								</div>
							) : null}
							{inspects && inspector && !inspectorDocks ? (
								<HeldSheet {...inspector} task={inspected} />
							) : null}
							{accompanies && besides && !companionDocks ? (
								<HeldSheet {...besides} task={companion} />
							) : null}
						</section>
					</HeadingContext>
				</PageTitle>
			</InPane>
		</BackRoute>
	);
}

function useColumns(page: HTMLElement | null): number {
	const [columns, setColumns] = useState(Number.POSITIVE_INFINITY);
	useLayoutEffect(() => {
		const panes = page?.parentElement;
		if (!page || !panes) return;
		const measure = () => {
			const yielding = Array.from(panes.children).filter(
				(other) =>
					other !== page &&
					other instanceof HTMLElement &&
					other.matches("[data-page]") &&
					other.getBoundingClientRect().width > 0,
			).length;
			setColumns(
				Math.floor(
					panes.getBoundingClientRect().width / widthOf("region-min"),
				) - yielding,
			);
		};
		measure();
		const resize = new ResizeObserver(measure);
		resize.observe(panes);
		resize.observe(page);
		return () => resize.disconnect();
	}, [page]);
	return columns;
}

function PlaceIntro({ description }: { description: Datum<string> }) {
	const [about] = useSelections([description]);
	if (!paints(about) && (about.painted || about.value === "")) return null;
	return (
		<p data-measure="" className={cn(text({ role: "body" }), PAGE_INTRO)}>
			{about.painted ? <Painted role="sentence" /> : about.value}
		</p>
	);
}
