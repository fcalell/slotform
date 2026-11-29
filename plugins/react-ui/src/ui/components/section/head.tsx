import { Collapsible } from "@base-ui/react/collapsible";
import {
	moreMenu,
	type Offered,
	offered,
	offerOf,
} from "@slotform/ui-core/acts";
import { cn } from "@slotform/ui-core/cn";
import type { IconLinkAct, Run, Runs } from "@slotform/ui-core/descriptors";
import {
	type Frame,
	useDrawsFailure,
	useSelections,
} from "@slotform/ui-core/react/read";
import { ReasonHostContext } from "@slotform/ui-core/react/reason";
import { useWords } from "@slotform/ui-core/react/words";
import { type Datum, paints, shownText } from "@slotform/ui-core/read";
import { PAGE_TITLE_FLOOR } from "@slotform/ui-core/roster/pane";
import {
	SECTION_ACTS,
	SECTION_HEAD,
	SECTION_HEAD_ROW,
	SECTION_LABEL,
	SECTION_TITLE,
	SECTION_TOGGLE,
} from "@slotform/ui-core/roster/section";
import { text } from "@slotform/ui-core/roster/shared";
import { partRuns, partText } from "@slotform/ui-core/runs";
import { type ReactNode, use } from "react";
import { IconButtonBase } from "../../atoms/button/glyph.tsx";
import { useReasonLine } from "../../atoms/button/reason.tsx";
import { Turn } from "../../atoms/turn.tsx";
import type { IconAct, MenuEntry } from "../../lib/act.ts";
import { RunText } from "../../lib/code.tsx";
import { HeadingContext } from "../../lib/heading.ts";
import { useTouch } from "../../lib/media.ts";
import { Painted } from "../../lib/paint.tsx";
import { BusyMark, FrameLine } from "../../lib/read.tsx";
import { IconActFace } from "../button/face.tsx";
import { Count } from "../count/index.tsx";
import { MenuBase } from "../menu/base.tsx";
import { Text } from "../text/index.tsx";

const PAINTED_LINE = "block overflow-hidden whitespace-nowrap";
const HEAD = "flex flex-col";
const HEAD_ROW = "flex items-center";
const TITLE_BLOCK = "flex flex-col grow min-w-0";
const TITLE_LINE = "flex items-center min-w-0";
const TITLE_FOLD = "flex min-w-0";
const TITLE = "truncate touch:whitespace-normal touch:break-words";
const NAME =
	"flex items-baseline min-w-0 h-[1lh] touch:h-auto touch:min-h-[1lh]";
const TOGGLE =
	"flex items-center grow min-w-0 -ms-gap leading-caption -my-[calc((var(--spacing-target)-1lh)*0.5)] text-start text-ink-meta hover:bg-wash-hover hover:text-ink-body active:bg-wash-press active:text-ink-body touch:my-0 touch:min-h-target";
const LAST = "whitespace-nowrap";
const LAST_COUNT = "inline-flex ms-gap";
const ACTS = "relative flex items-center min-w-0 max-w-full";

function lastCharacter(runs: Runs): [Runs, Runs] {
	const end = runs.at(-1);
	if (end === undefined) return [[], []];
	const before = runs.slice(0, -1);
	if (typeof end !== "string") return [before, [end]];
	const last = Array.from(end).at(-1) ?? "";
	return [[...before, end.slice(0, end.length - last.length)], [last]];
}

/** A Section's head: the heading with its count, its description, its act and more, the line of its read's state and a blocked act's reason. */
export function SectionHead(props: {
	title: Datum<Run>;
	/** The body is a list (`items` that are not facts alone): only a list's head counts, so a head over parts, or over a sheet whose every row has a label (a definition list), draws none whatever its frame's read holds. */
	list: boolean;
	/** The body's total, when the frame gives none. */
	count?: number;
	description?: Datum<string>;
	act?: Offered<IconAct | IconLinkAct>;
	more?: Offered<readonly MenuEntry[]>;
	/** The Section folds: the title is the toggle. */
	foldable: boolean;
	open: boolean;
	/** The id of the body the toggle controls. */
	bodyId: string;
	/** The Section's frame, whose count, busy mark and state line the head draws. */
	frame: Frame;
}) {
	const {
		title,
		list,
		count,
		description,
		act,
		more,
		foldable,
		open,
		bodyId,
		frame,
	} = props;
	const level = use(HeadingContext);
	const Heading = `h${level}` as const;
	const actOf = offered<IconAct | IconLinkAct>(act);
	const moreOf = offered<readonly MenuEntry[]>(more);
	const [named, said, shownAct, shownMore] = useSelections([
		title,
		description,
		actOf,
		moreOf,
	]);
	const heading = named.painted ? undefined : named.value;
	const label = heading === undefined ? "" : partText(heading);
	const waiting = paints(named) ? { "aria-hidden": true, inert: true } : {};
	useDrawsFailure([actOf, moreOf]);
	const words = useWords();
	const { waits, given, blocked } = offerOf(words, shownAct);
	const reason = useReasonLine(blocked, true);
	const described = shownText(said);
	let sentence: ReactNode = null;
	if (described?.painted)
		sentence = (
			<Text kind="meta">
				<span className={PAINTED_LINE}>
					<Painted role="phrase" />
				</span>
			</Text>
		);
	else if (described) sentence = <Text kind="meta">{described.text}</Text>;
	const answered = list && (frame.shape === "ready" || frame.shape === "empty");
	const total = answered ? (count ?? frame.count) : undefined;
	const tally =
		total !== undefined && total !== 0 ? <Count value={total} /> : null;
	let actNode: ReactNode = null;
	if (waits) actNode = <IconButtonBase icon="Plus" label="" painted />;
	else if (given !== undefined)
		actNode = (
			<ReasonHostContext value={reason.host}>
				<IconActFace act={given} />
			</ReasonHostContext>
		);
	const menu = moreMenu(words, shownMore);
	const touch = useTouch();
	const [lead, last] =
		heading === undefined ? [[], []] : lastCharacter(partRuns(heading));
	const shown = (
		<>
			<span
				className={cn(
					text({ role: "heading" }),
					SECTION_LABEL,
					SECTION_TITLE,
					NAME,
				)}
			>
				<span className={TITLE}>
					{heading !== undefined ? (
						touch && tally !== null ? (
							<>
								<RunText runs={lead} fit="name" bound wraps />
								<span className={LAST}>
									<RunText runs={last} fit="name" bound wraps />
									<span className={LAST_COUNT}>{tally}</span>
								</span>
							</>
						) : (
							<RunText runs={lead.concat(last)} fit="name" bound wraps />
						)
					) : paints(named) ? (
						<Painted role="title" />
					) : null}
				</span>
				{touch && heading !== undefined ? null : tally}
			</span>
			<BusyMark frame={frame} />
		</>
	);
	if (named.painted && !paints(named)) return null;
	return (
		<div className={cn(SECTION_HEAD, HEAD)}>
			<div className={cn(SECTION_HEAD_ROW, HEAD_ROW)}>
				<div className={cn(TITLE_BLOCK, PAGE_TITLE_FLOOR)}>
					{foldable ? (
						<Heading className={TITLE_FOLD} {...waiting}>
							<Collapsible.Trigger
								aria-controls={bodyId}
								className={cn(SECTION_TOGGLE, TOGGLE)}
							>
								{shown}
								<Turn name="ChevronDown" turned={!open} by="quarter" />
							</Collapsible.Trigger>
						</Heading>
					) : (
						<Heading className={cn(SECTION_TITLE, TITLE_LINE)} {...waiting}>
							{shown}
						</Heading>
					)}
					{sentence}
				</div>
				{actNode || menu.painted || menu.items.length ? (
					<div className={cn(SECTION_ACTS, ACTS)}>
						{actNode}
						{menu.painted || menu.items.length ? (
							<MenuBase
								label={`${words.more} ${label}`}
								title={label}
								items={menu.items}
								painted={menu.painted}
							/>
						) : null}
					</div>
				) : null}
			</div>
			<FrameLine frame={frame} />
			{reason.line}
		</div>
	);
}
