import { endedItems, type Offered, offered } from "@slotform/ui-core/acts";
import { cn } from "@slotform/ui-core/cn";
import type {
	IconLinkAct,
	LinkAct,
	Route,
	Run,
} from "@slotform/ui-core/descriptors";
import { BACK_GLYPH } from "@slotform/ui-core/list-state";
import { actsSplit, trailSplit } from "@slotform/ui-core/overflow";
import {
	type Frame,
	useDrawsFailure,
	useSelections,
} from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import {
	type Datum,
	endedReason,
	isEnded,
	paints,
} from "@slotform/ui-core/read";
import type { TrailPart } from "@slotform/ui-core/route";
import { isCode, partRuns, partText } from "@slotform/ui-core/runs";
import type { Tone } from "@slotform/ui-core/tokens";
import {
	ITEM_OVERLINE,
	PAGE_HEAD,
	PAGE_TITLE_FLOOR,
	PAGE_TOP_BAR,
	PAGE_WITHIN,
	PAGE_WITHIN_SEP,
	TITLE_CODE,
	text,
} from "@slotform/ui-core/variants";
import { Fragment, use } from "react";
import { IconButtonBase, IconButtonLink } from "../../atoms/button/glyph.tsx";
import { type IconAct, type MenuEntry, wiringOf } from "../../lib/act.ts";
import { RunText } from "../../lib/code.tsx";
import { ShellMenu } from "../../lib/container.ts";
import { useTouch } from "../../lib/media.ts";
import { follow, isPage } from "../../lib/navigate.ts";
import { Painted } from "../../lib/paint.tsx";
import { TrailLine } from "../../lib/parts-line.tsx";
import { BusyMark, FrameLine } from "../../lib/read.tsx";
import { IconActFace } from "../button/face.tsx";
import { Button } from "../button/index.tsx";
import { drawsNoName } from "../item-header/base.tsx";
import { MenuBase } from "../menu/base.tsx";
import type { PickOneProps } from "../picker/index.tsx";
import { ContextPick, type Folded } from "./context.tsx";

// A record's Back, Close and Expand: docs/architecture/ui-core/layout.md, "Panes".
const ALONE = "[display:var(--pane-back,flex)]";
const SPACE_BACK = "flex";
const BESIDE = "[display:var(--pane-close,none)]";
const EXPAND = "[display:var(--pane-expand,none)]";
const HEAD = "flex flex-col";
// On touch the head carries a step of block padding, and the back act or the
// menu act reaches the page inset by its start, the acts by their end. The row
// is one line at every width: the title truncates and keeps its floor (two
// fifths of the row, a structural fraction, never a width), the first act
// stands and the rest stand in the more menu (`actsSplit`).
const ROW = "flex items-center";
const START = "touch:-ms-icon-inset";
// Which More stands, the plain one or the one the context pick leads, is the
// pick's form (`ContextPick`).
const MORE_WHOLE = "hidden context-whole:contents";
const MORE_FOLDED = "contents context-whole:hidden";
const ACTS = "flex shrink-0 items-center gap-gap ms-auto touch:-me-icon-inset";
// The title's line: the trail, then the heading, the busy mark after the
// title. The line's floor is `PAGE_TITLE_FLOOR`'s min-width: a `min-w-0` here
// would replace it, so the title would give way to the switcher or the acts to
// nothing. On touch a place's Pane under other places stands its trail as an
// overline over the heading.
const TITLE = "flex grow items-center gap-gap";
const TITLE_UNDER = "touch:flex-col touch:items-stretch touch:gap-0";
const HEADING = "flex min-w-0 grow items-center gap-gap";
const OVERLINE = "hidden touch:[display:var(--pane-trail,flex)]";
const NAME = "min-w-0 truncate";
// A record's name under the bar on touch: docs/architecture/ui-core/layout.md, "Record head".
const NAME_WAITS = "touch:record-name-waits";
// The trail stands whole beside the title: it keeps its own width up to three
// fifths of the line, and the name, which the body's head repeats whole, gives
// way first, so a name that waits (its filler) never cuts a place's word. The
// top place and the current one stand; the places between stand from
// `trailWhole` of the Pane (`trail-whole:`) and below it fold into one act,
// the trail's split (`trailSplit`). Each slash is a part of its own that is
// never cut. On touch the bar holds the back act and the name alone, as
// the phone's holds one part, so the name is never cut to a few letters; a
// record whose name will not come (its read ended) keeps its trail there.
// Which Pane draws the trail (`--pane-trail`): docs/architecture/ui-core/layout.md, "Bar".
const WITHIN =
	"[display:var(--pane-trail,flex)] shrink-0 items-center max-w-3/5";
const WITHIN_WIDE = "touch:hidden";
const WITHIN_SEP = "shrink-0";
const TRAIL_WHOLE = "hidden trail-whole:contents";
const TRAIL_FOLDED = "contents trail-whole:hidden";
const CRUMB = "min-w-0 truncate";
const CRUMB_LINK = "hover:text-ink-body active:text-ink-body";

/** A Pane's bar: the back act, the title, the context pick, the acts and more, and the line of its read's state. The bar is one line: the first act stands as its icon and the rest stand in the more menu, before its own items, at every width; the title keeps two fifths of the row, and the context pick's label truncates before the title is cut below it; below `contextWhole` of the Pane the context pick is the first row of More, which opens its list. It subscribes to the title and the acts itself, so a title or an act's read landing renders the bar and nothing under the Pane's body. A record's bar whose read failed or answered not found draws its trail at every density, then the record's kind after the slash (its `noun`, else "Failed" or "Not found"), and none of the acts; its back act stands where the Pane stands alone, and its close act only where the read failed, a missing record's way back being its Back. Outside the package's exports. */
export function PaneHead(props: {
	/** The places above the Pane's own, the top first: on the desktop each drawn before the title in the meta ink, a slash apart (a place that is a page a link to it, a folder text), the top standing and the rest standing where the Pane is `trailWhole` wide or more, below it folded into one act whose menu lists the pages among them; on touch a place's Pane draws them as an overline over its title, cut at its start; the Panes says which Pane draws it (`--pane-trail`). */
	trail?: readonly TrailPart[];
	/** Where a record lives, drawn after the trail and before its name, parted from it by a slash, on the desktop; on touch the bar holds the name alone, the trail and the place standing at the start of the head's overline, and in the bar only once the record's read ended. */
	within?: TrailPart;
	/** The id of the heading the title stands in, which names the Pane while the title is no filler. A record's Pane (`headed`) leaves it to its head, which holds the heading; the bar holds the id, as a paragraph, only where the name is empty and the head draws none. */
	titleId?: string;
	/** What the bar draws: the Pane's title, or the place of a record. */
	title: Datum<Run>;
	/** A record's way back, to the place's Pane as it stood: Back or Close. The place's Pane has none. */
	back?: Route;
	/** A record's Expand act, which folds the place's Pane away and, `expanded`, stands as Collapse. */
	expand?: { expanded: boolean; onAct: () => void };
	/** The Pane stands in a room Panes, alone. */
	far?: boolean;
	acts?: readonly Offered<IconAct | IconLinkAct>[];
	more?: Offered<readonly MenuEntry[]>;
	/** The context the page reads in, drawn as a pill after the title. */
	context?: Omit<PickOneProps<string | null>, "fit">;
	/** The tone of the context the page reads in, the dot before the pick's label. */
	state?: Tone;
	/** The Pane's frame, whose busy mark and state line the bar draws. */
	frame: Frame;
	/** The body's head shows the record's name: on touch the bar's waits until the head's scrolls up under the bar. */
	headed?: boolean;
	/** The kind of record the Pane shows, which a missing read's bar names. */
	noun?: string;
}) {
	const {
		trail = [],
		within,
		titleId,
		title,
		back,
		expand,
		far,
		acts,
		more,
		context,
		state,
		frame,
		headed,
		noun,
	} = props;
	// A Pane whose own read failed or answered not found draws none of its acts:
	// the page below the bar is the failed or missing shape, whose Retry (or way
	// back) is the one act, and an act of the read that ended would only stand
	// blocked beside it. A record's bar keeps where it lived and the way back.
	const gone = isEnded(frame.shape);
	const touch = useTouch();
	const words = useWords();
	const menu = use(ShellMenu);
	const moreOf = offered<readonly MenuEntry[]>(more);
	const actsOf = (acts ?? []).map((one) => offered<IconAct | IconLinkAct>(one));
	const [name, overflowAt, ...actionAt] = useSelections([
		title,
		moreOf,
		...actsOf,
	]);
	useDrawsFailure([moreOf, ...actsOf]);
	const goBack =
		back === undefined ? null : (
			<span className={cn(far ? SPACE_BACK : ALONE, START)}>
				<IconButtonLink icon={BACK_GLYPH} label={words.back} href={back} />
			</span>
		);
	// On touch the shell's menu act (the way to its places) leads a Pane with
	// no way back; on the desktop the places stand in the sidebar.
	const pick =
		touch && menu && back === undefined ? (
			<span className={START}>
				<Button
					glyph
					icon={menu.icon}
					label={menu.label}
					onAct={menu.onAct}
					{...wiringOf(menu)}
				/>
			</span>
		) : null;
	// An act is painted, inert, while its own datum waits; a selection's shape
	// is unknown until it lands, so its paint is a bare glyph. One whose read
	// ended stands blocked with the sentence for its name, never a false yes.
	const built = actionAt.map((one, at) => {
		if (!one.painted) {
			return <IconActFace key={one.value.label} act={one.value} />;
		}
		const ended = endedReason(words, one.phase);
		return (
			<IconButtonBase
				key={at}
				icon={ended ? "CircleAlert" : "Ellipsis"}
				label={ended ?? ""}
				disabled={ended !== undefined}
				painted={ended === undefined}
			/>
		);
	});
	const overflowEnded = overflowAt.painted
		? endedReason(words, overflowAt.phase)
		: undefined;
	const own = overflowEnded
		? endedItems(words, overflowEnded)
		: overflowAt.painted
			? []
			: (overflowAt.value ?? []);
	const { standing } = actsSplit(built);
	// The acts folded into the menu stand before its own, in their order; one
	// whose read waits has no name yet and one whose read ended stands blocked.
	const folded = actsSplit(actionAt).folded.flatMap(
		(one): readonly MenuEntry[] => {
			if (!one.painted) return [one.value];
			const ended = endedReason(words, one.phase);
			return ended ? endedItems(words, ended) : [];
		},
	);
	const items: readonly MenuEntry[] = [...folded, ...own];
	// The touch sheet of the more menu is titled by the Pane's record, its
	// title (a record's name), as a row's is by the row; the act keeps "More"
	// as its name. A title that waits or ended leaves the sheet "More".
	const named = name.painted ? "" : partText(name.value);
	// A Pane whose read answered not found has its way back in the missing
	// form, Back under its sentence, so the bar draws no Close beside it: one
	// way out, not two.
	const close =
		far || back === undefined || frame.shape === "missing" ? null : (
			<span className={BESIDE}>
				<IconButtonLink icon="X" label={words.close} href={back} />
			</span>
		);
	// A record whose read ended has nothing to read wider.
	const widen =
		far || expand === undefined || gone ? null : (
			<span className={EXPAND}>
				<IconButtonBase
					icon={expand.expanded ? "Minimize2" : "Maximize2"}
					label={expand.expanded ? words.collapse : words.expand}
					onClick={expand.onAct}
				/>
			</span>
		);
	const sheetTitle = named === "" ? words.more : named;
	const overflow =
		!gone && (overflowAt.painted || items.length) ? (
			<MenuBase
				label={words.more}
				title={sheetTitle}
				items={items}
				painted={
					overflowAt.painted &&
					overflowEnded === undefined &&
					folded.length === 0
				}
			/>
		) : null;
	// The bar's end: below `contextWhole` More leads with the context pick's
	// row, and stands for it where the bar has no More; a Pane whose read ended
	// keeps the pick and none of its acts.
	const end = (folded?: Folded) => (
		<span className={ACTS}>
			{gone ? null : standing}
			{folded ? (
				<>
					<span className={MORE_WHOLE}>{overflow}</span>
					<span className={MORE_FOLDED}>
						<MenuBase
							label={words.more}
							title={sheetTitle}
							items={[...folded.lead, ...(gone ? [] : items)]}
							opens={folded.opens}
						/>
					</span>
				</>
			) : (
				overflow
			)}
			{widen}
			{close}
		</span>
	);
	const nameless = drawsNoName(name);
	// A Pane whose read answered not found has no name to draw, no back act (the
	// missing shape's Back is its one way out) and no acts, and beside another its
	// bar stands the line its neighbours' bars do: it names what is missing, the
	// record's kind, else "Not found". A record's bar whose name will not come
	// (its read failed, or the name landed empty) names its kind too, after its
	// trail and its slash, so the record's line (and the region it names)
	// is never the place's Pane's alone.
	const kind =
		nameless && (within !== undefined || frame.shape === "missing")
			? kindWord(noun, frame, words)
			: undefined;
	// The title is the Pane's heading in every form it draws: a waiting title
	// paints inside it, named by the waiting word since its filler is hidden,
	// so the page keeps its heading while the title loads. A title whose read
	// ended draws nothing, the body's failed or missing shape standing as the
	// heading, and a record's place is no heading: each stands as a paragraph of
	// the title's own look.
	// A record's head holds the heading (and the id), the bar's title a paragraph;
	// the bar holds the id when the head has no name to carry it (empty, or its read ended).
	const holds = titleId !== undefined && (!headed || nameless);
	// A nameless record's bar names its kind, which stands as the heading.
	const Title =
		holds && (!nameless || kind !== undefined) ? ("h2" as const) : "p";
	const waits = holds && paints(name);
	// The top place stands; the places between stand where the bar holds the
	// whole trail and fold below it, their pages listed in the fold's menu (a
	// folder there leads nowhere).
	const { top, between } = trailSplit(trail);
	const pages = between.flatMap((one): readonly LinkAct[] =>
		isPage(one.route) ? [{ label: one.label, href: one.route }] : [],
	);
	const overlined = within === undefined && trail.length > 0;
	const sep = <span aria-hidden className={cn(PAGE_WITHIN_SEP, WITHIN_SEP)} />;
	const crumb = (part: TrailPart, at: number) => (
		<Fragment key={part.route ?? at}>
			<Crumb part={part} />
			{sep}
		</Fragment>
	);
	const nav =
		trail.length > 0 || within ? (
			<nav
				aria-label={words.breadcrumb}
				className={cn(
					text({ role: "body" }),
					PAGE_WITHIN,
					WITHIN,
					(within === undefined || !(gone || nameless)) && WITHIN_WIDE,
				)}
			>
				{top.map(crumb)}
				{between.length > 0 ? (
					<span className={TRAIL_WHOLE}>{between.map(crumb)}</span>
				) : null}
				{pages.length > 0 ? (
					<span className={TRAIL_FOLDED}>
						<MenuBase
							label={words.morePlaces}
							title={words.morePlaces}
							items={pages}
						/>
						{sep}
					</span>
				) : null}
				{within ? crumb(within, trail.length) : null}
			</nav>
		) : null;
	// The head is one tree on both densities, so crossing the density line
	// keeps its acts and their focus.
	return (
		<header className={cn(PAGE_HEAD, HEAD)}>
			<div className={cn(PAGE_TOP_BAR, ROW)}>
				{goBack}
				{pick}
				<div className={cn(PAGE_TITLE_FLOOR, TITLE, overlined && TITLE_UNDER)}>
					{nav}
					{overlined ? (
						<TrailLine
							trail={trail.map((one) => one.label)}
							className={cn(ITEM_OVERLINE, OVERLINE)}
						/>
					) : null}
					<Title
						id={holds ? titleId : undefined}
						aria-label={waits ? words.waiting : undefined}
						className={cn(text({ role: "heading" }), HEADING)}
					>
						<span className={cn(NAME, headed && NAME_WAITS)}>
							{paints(name) ? (
								<Painted role="title" />
							) : name.painted || kind !== undefined ? (
								kind
							) : isCode(name.value) ? (
								<code className={TITLE_CODE}>{name.value.code}</code>
							) : (
								<RunText runs={partRuns(name.value)} fit="name" />
							)}
						</span>
						<BusyMark frame={frame} />
					</Title>
				</div>
				{context ? (
					<ContextPick context={context} state={state}>
						{end}
					</ContextPick>
				) : (
					end()
				)}
			</div>
			<FrameLine frame={frame} />
		</header>
	);
}

// The word a nameless record's bar names it by: its kind, else what ended it.
function kindWord(
	noun: string | undefined,
	frame: Frame,
	words: ReturnType<typeof useWords>,
): string {
	if (noun !== undefined)
		return `${noun.charAt(0).toUpperCase()}${noun.slice(1)}`;
	if (frame.shape === "failed") return words.failed;
	return words.notFound;
}

// A place of the trail: a link to it where it is a page, else (a folder, a
// place outside a Shell) its words.
function Crumb({ part }: { part: TrailPart }) {
	const label = <RunText runs={partRuns(part.label)} fit="name" />;
	return isPage(part.route) ? (
		<a href={part.route} onClick={follow} className={cn(CRUMB, CRUMB_LINK)}>
			{label}
		</a>
	) : (
		<span className={CRUMB}>{label}</span>
	);
}
