import { cn } from "@slotform/ui-core/cn";
import type { IconLinkAct, Run } from "@slotform/ui-core/descriptors";
import type { ProcedureCall } from "@slotform/ui-core/form";
import {
	FrameHolds,
	hasBody,
	useFrame,
	usePainted,
} from "@slotform/ui-core/react/read";
import {
	type Datum,
	isEnded,
	NO_HOLDS,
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
	ROWS_MEASURED,
} from "@slotform/ui-core/roster/pane";
import { SCROLL_Y } from "@slotform/ui-core/roster/shared";
import { type TrailPart, trailEnds } from "@slotform/ui-core/route";
import {
	type ReactNode,
	use,
	useId,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import type { Closed } from "../../lib/closed.ts";
import {
	BackRoute,
	InPane,
	PageTitle,
	PanesContainer,
	PlaceTrail,
	useFootRegion,
} from "../../lib/container.ts";
import type { Empty } from "../../lib/empty.tsx";
import { useFootFocus, usePaneFocus } from "../../lib/focus.ts";
import { HeadingContext } from "../../lib/heading.ts";
import { useParentRoute, useReturnRoute } from "../../lib/navigate.ts";
import { busyOf, FrameBody, stillOf } from "../../lib/read.tsx";
import { useScrolls } from "../../lib/scrolls.ts";
import { Scroller, useScroller } from "../../lib/window.tsx";
import { Button } from "../button/index.tsx";
import { ItemHeaderBase, type ItemHeaderParts } from "../item-header/base.tsx";
import { SheetDocked } from "../sheet/docked.tsx";
import type { SheetProps } from "../sheet/index.tsx";
import { type PaneBar, PaneHead } from "./head.tsx";

const PANE =
	"@container/page group/pane flex flex-col min-h-0 grow basis-0 min-w-0";
const RECORD_SCOPE = "record-scope";
const BODY = `grow min-h-0 ${SCROLL_Y}`;
const GRID = "auto-rows-max content-start";
const FLEX = "flex flex-col";
const MEASURED =
	"*:max-w-reading [&>[data-wide]]:max-w-none [&>:has([data-wide])]:max-w-none [&>[data-thread]]:max-w-none";
const REGION = "flex flex-col grow min-h-0";
const DOCKED =
	"flex flex-col items-center shrink-0 empty:hidden [anchor-name:--docked-foot]";
const FLOAT_ANCHOR = "relative h-0 shrink-0 hidden place-max-tablet:block";
const FLOAT = "absolute bottom-0 end-0 flex";
const FLOAT_ACT = "flex";
const FOOT_WIDE = "has-[[data-wide]]:[--foot-column:100%]";

export type { RecordFact } from "@slotform/ui-core/descriptors";

/** A record's head in its Pane: the parts of the head under the bar (the overline, the facts, the description, the image). */
export type RecordHead<V extends string | null = string> = ItemHeaderParts<V>;

type PaneKindProps<V extends string | null> =
	| {
			/** Not given with `record`: the place's own Pane is titled by the place. */
			title?: never;
			/** Not given with `title`. */
			record?: undefined;
			/** Not given without `record`. */
			expand?: never;
	  }
	| {
			/** The record's name, in the bar and over its head (a short phrase; wraps). */
			title: Datum<Run>;
			/** The parts of the record's head under the bar, given with `title`. */
			record: RecordHead<V>;
			/** The record's bar leads its acts with Expand, which folds the place's Pane away so the record takes the Panes, and Collapse, which brings it back: for a record that wants the width (a Canvas, a wide Table). */
			expand?: boolean;
	  };

interface PaneBase<P extends ProcedureCall> extends Closed, PaneBar {
	/** The sentence the Pane's page says when its read answers not found, in place of the one `noun` words (a sentence, ending in a full stop). */
	missing?: string;
	/** The place's one act that floats over the bottom end of the body where the Pane stands alone below `tablet`: the way to what stands beside it on a wider screen. */
	float?: IconLinkAct;
	/** What docks at the Pane's foot, the body scrolling under it: a `Table`'s chosen bar, or a `Thread`'s composer. */
	foot?: ReactNode;
	/** A task over the foot: while it is `open` the sheet docks there in the foot's place. */
	sheet?: SheetProps<P>;
	/** The body's one child is a filler (a `Thread` or a `Canvas`) that takes the body's free height; without it the body is the two-column grid every Section's definition rows align to. */
	fill?: boolean;
	/** The Pane's sections, a sections gap apart; none stand while the `read` is empty and the Pane declares an `empty`. */
	children?: ReactNode;
}

/** A column of a `Panes`: the place's own, or a record's (`title` and `record` given together). `empty` belongs to the `read` it answers for, so a Pane given one without the other does not type-check. */
export type PaneProps<
	V extends string | null = string,
	P extends ProcedureCall = ProcedureCall,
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
	P extends ProcedureCall = ProcedureCall,
>({
	title: name,
	record,
	expand,
	noun,
	missing,
	acts,
	more,
	context,
	state,
	float,
	foot,
	sheet,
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
	const [paneNode, setPaneNode] = useState<HTMLElement | null>(null);
	usePaneFocus(paneNode);
	const body = useRef<HTMLDivElement | null>(null);
	const scroll = useScroller(body);
	useScrolls(scroll.node);
	const dock = useRef<HTMLDivElement | null>(null);
	const task = sheet?.open ? sheet : undefined;
	const region = useFootRegion(task !== undefined, dock, body);
	useFootFocus(dock);
	const docked = task ? <SheetDocked {...task} region={region.value} /> : foot;
	const footed = Boolean(docked);
	const flexed =
		fill === true || isEnded(frame.shape) || frame.shape === "empty";
	const named = filler ? undefined : titleId;
	const head = record ? (
		<ItemHeaderBase
			name={title}
			nameId={named}
			trail={[...above, here].map((one) => one.label)}
			overline={record.overline}
			facts={record.facts}
			description={record.description}
			image={record.image}
		/>
	) : null;
	const content = record ? (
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
							ref={setPaneNode}
							aria-labelledby={named}
							aria-busy={busyOf(frame)}
							data-still={stillOf(frame)}
							data-page=""
							data-expanded={expanded ? "" : undefined}
							data-standing={record && toward === undefined ? "" : undefined}
							data-fill={fill ? "" : undefined}
							className={cn(PANE, record && RECORD_SCOPE)}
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
								headed={record !== undefined && !isEnded(frame.shape)}
								noun={noun}
							/>
							{bodied || footed ? (
								<div
									ref={footed ? region.ref : undefined}
									className={cn(REGION, FOOT_WIDE)}
								>
									{bodied ? (
										<div
											ref={scroll.ref}
											className={cn(
												PAGE_BODY,
												flexed ? FLEX : [ROWS_MEASURED, GRID],
												BODY,
												MEASURED,
												footed ? PAGE_BODY_OVER_FOOT : PAGE_BODY_UNDER_TOAST,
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
						</section>
					</HeadingContext>
				</PageTitle>
			</InPane>
		</BackRoute>
	);
}
