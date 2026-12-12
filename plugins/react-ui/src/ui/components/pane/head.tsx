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
import {
	PAGE_HEAD,
	PAGE_TITLE_FLOOR,
	PAGE_TOP_BAR,
	PAGE_WITHIN,
	PAGE_WITHIN_SEP,
} from "@slotform/ui-core/roster/pane";
import { text } from "@slotform/ui-core/roster/shared";
import type { TrailPart } from "@slotform/ui-core/route";
import { isCode, partRuns, partText } from "@slotform/ui-core/runs";
import type { Tone } from "@slotform/ui-core/tokens";
import { Fragment, use } from "react";
import { IconButtonBase, IconButtonLink } from "../../atoms/button/glyph.tsx";
import { type IconAct, type MenuEntry, wiringOf } from "../../lib/act.ts";
import { RunText } from "../../lib/code.tsx";
import { ShellMenu } from "../../lib/container.ts";
import { follow, isPage } from "../../lib/navigate.ts";
import { Painted } from "../../lib/paint.tsx";
import { BusyMark, FrameLine } from "../../lib/read.tsx";
import { IconActFace } from "../button/face.tsx";
import { Button } from "../button/index.tsx";
import { codeName, drawsNoName } from "../item-header/base.tsx";
import { MenuBase } from "../menu/base.tsx";
import type { PickOneProps } from "../picker/index.tsx";
import { ContextPick, type Folded } from "./context.tsx";

const ALONE = "[display:var(--pane-back,flex)]";
const EXPAND = "[display:var(--pane-expand,none)]";
const HEAD = "flex flex-col";
const ROW = "flex items-center";
const START = "touch:-ms-icon-inset";
const MORE_WHOLE = "hidden context-whole:contents";
const MORE_FOLDED = "contents context-whole:hidden";
const ACTS = "flex shrink-0 items-center gap-gap ms-auto touch:-me-icon-inset";
const TITLE = "flex grow items-center gap-gap";
const HEADING = "flex min-w-0 grow items-center gap-gap";
const NAME = "min-w-0 truncate";
const WITHIN = "flex shrink-0 items-center";
const ABOVE = "[display:var(--pane-trail,contents)]";
const WITHIN_SEP = "shrink-0";
const TRAIL_WHOLE = "hidden trail-whole:contents";
const TRAIL_FOLDED = "contents trail-whole:hidden";
const CRUMB = "shrink-0 whitespace-nowrap";
const CRUMB_NEAR = "min-w-0 truncate";
const CRUMB_LINK = "hover:text-ink-body active:text-ink-body";

/** What a Pane gives its bar and its body: the acts, the context and the kind of record it shows. */
export interface PaneBar {
	/** Icon acts after the title, the primary first: those that do not fit beside the title fold into the bar's more menu, the last first. */
	acts?: readonly Offered<IconAct | IconLinkAct>[];
	/** The acts past the acts, in a menu under the more act. */
	more?: Offered<readonly MenuEntry[]>;
	/** The scope the page reads in, picked in the bar: an outlined pill after the title, folding into the first row of More where the Pane is too narrow. */
	context?: Omit<PickOneProps<string | null>, "fit">;
	/** The tone of the scope the page reads in: a dot in the state's colour before the context pick's label. */
	state?: Tone;
	/** The kind of record the Pane shows (a short lowercase noun: "project"), which a read answering not found words its sentence with and the bar names. */
	noun?: string;
}

/** A Pane's bar: the back act, the title, the context pick, the acts and more, and the line of its read's state. */
export function PaneHead(
	props: PaneBar & {
		/** The places above the Pane's own, the top first: each drawn before the title in the meta ink, a slash apart (a place that is a page a link to it, a folder text). Where the Pane is narrower than `trailWhole` the nearest stands and those above it fold into one act whose menu lists the pages among them; the Panes says which Pane draws the places above the nearest (`--pane-trail`). */
		trail?: readonly TrailPart[];
		/** Where a record lives: the nearest place of its trail, drawn before its name, parted from it by a slash. */
		within?: TrailPart;
		/** The id of the heading the title stands in, which names the Pane. */
		titleId: string;
		/** What the bar draws: the Pane's title, or the place of a record. */
		title: Datum<Run>;
		/** A record's way back, to the place's Pane as it stood, drawn as Back where the record's Pane stands alone. The place's Pane has none. */
		back?: Route;
		/** A record's Expand act, before the acts, which folds the place's Pane away and, `expanded`, stands as Collapse; given for a record's Pane that asks for it. */
		expand?: { expanded: boolean; onAct: () => void };
		/** The Pane's frame, whose busy mark and state line the bar draws. */
		frame: Frame;
	},
) {
	const {
		trail = [],
		within,
		titleId,
		title,
		back,
		expand,
		acts,
		more,
		context,
		state,
		frame,
		noun,
	} = props;
	const gone = isEnded(frame.shape);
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
			<span className={cn(ALONE, START)}>
				<IconButtonLink icon={BACK_GLYPH} label={words.back} href={back} />
			</span>
		);
	const pick =
		menu && back === undefined ? (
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
	const held = overflowAt.painted ? [] : (overflowAt.value ?? []);
	const own = overflowEnded ? endedItems(words, overflowEnded) : held;
	const { standing } = actsSplit(built);
	const folded = actsSplit(actionAt).folded.flatMap(
		(one): readonly MenuEntry[] => {
			if (!one.painted) return [one.value];
			const ended = endedReason(words, one.phase);
			return ended ? endedItems(words, ended) : [];
		},
	);
	const items: readonly MenuEntry[] = [...folded, ...own];
	const named = name.painted ? "" : partText(name.value);
	const widen =
		expand === undefined || gone ? null : (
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
	const end = (folded?: Folded) => (
		<span className={ACTS}>
			{widen}
			{gone ? null : standing}
			{folded ? (
				<>
					<span className={MORE_WHOLE}>{overflow}</span>
					<span className={MORE_FOLDED}>
						<MenuBase
							label={words.more}
							title={sheetTitle}
							items={[...folded.lead, ...(gone ? [] : items)]}
						/>
					</span>
				</>
			) : (
				overflow
			)}
		</span>
	);
	const nameless = drawsNoName(name);
	const kind =
		nameless && (within !== undefined || frame.shape === "missing")
			? kindWord(noun, frame, words)
			: undefined;
	const drawnName = () => {
		if (paints(name)) return <Painted role="title" />;
		if (name.painted || kind !== undefined) return kind;
		if (isCode(name.value)) return codeName(name.value.code);
		return <RunText runs={partRuns(name.value)} fit="name" />;
	};
	const Title = !nameless || kind !== undefined ? ("h2" as const) : "p";
	const { folds, near } = trailSplit(within ? [...trail, within] : trail);
	const pages = folds.flatMap((one): readonly LinkAct[] =>
		isPage(one.route) ? [{ label: one.label, href: one.route }] : [],
	);
	const sep = <span aria-hidden className={cn(PAGE_WITHIN_SEP, WITHIN_SEP)} />;
	const crumb = (part: TrailPart, at: number, cut: string) => (
		<Fragment key={part.route ?? at}>
			<Crumb part={part} className={cut} />
			{sep}
		</Fragment>
	);
	const nav = near ? (
		<nav
			aria-label={words.breadcrumb}
			className={cn(text({ role: "body" }), PAGE_WITHIN, WITHIN)}
		>
			{folds.length > 0 ? (
				<span className={ABOVE}>
					<span className={TRAIL_WHOLE}>
						{folds.map((part, at) => crumb(part, at, CRUMB))}
					</span>
					<span className={TRAIL_FOLDED}>
						{pages.length > 0 ? (
							<MenuBase
								label={words.morePlaces}
								title={words.morePlaces}
								items={pages}
							/>
						) : (
							<span aria-hidden className={CRUMB}>
								…
							</span>
						)}
						{sep}
					</span>
				</span>
			) : null}
			{near ? crumb(near, folds.length, CRUMB_NEAR) : null}
		</nav>
	) : null;
	return (
		<header className={cn(PAGE_HEAD, HEAD)}>
			<div className={cn(PAGE_TOP_BAR, ROW)}>
				{goBack}
				{pick}
				<div className={cn(PAGE_TITLE_FLOOR, TITLE)}>
					{nav}
					<Title
						id={titleId}
						aria-label={paints(name) ? words.waiting : undefined}
						className={cn(text({ role: "heading" }), HEADING)}
					>
						<span className={NAME}>{drawnName()}</span>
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

function Crumb({ part, className }: { part: TrailPart; className: string }) {
	const label = <RunText runs={partRuns(part.label)} fit="name" />;
	return isPage(part.route) ? (
		<a href={part.route} onClick={follow} className={cn(className, CRUMB_LINK)}>
			{label}
		</a>
	) : (
		<span className={className}>{label}</span>
	);
}
