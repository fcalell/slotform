import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "@slotform/ui-core/cn";
import type {
	OptionPick,
	RecordFact,
	RowMark,
	Run,
	Runs,
} from "@slotform/ui-core/descriptors";
import {
	factKey,
	isChipFact,
	isMarkFact,
	isStatusFact,
	isWarningFact,
	says,
	wordless,
} from "@slotform/ui-core/list-state";
import { useArrivals } from "@slotform/ui-core/react/arrive";
import { useSelections } from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import { type Datum, type Drawn, paints } from "@slotform/ui-core/read";
import {
	factParts,
	filled,
	isCode,
	partRuns,
	partText,
} from "@slotform/ui-core/runs";
import {
	BADGE_LINE,
	BLOCK_IN,
	FIGURES,
	ITEM_FACT_HIT,
	ITEM_HEADER,
	ITEM_HEADER_PICTURE,
	ITEM_OVERLINE,
	ITEM_PILL,
	ITEM_PILL_ACT,
	ITEM_PILL_GLYPH,
	TITLE_CODE,
	text,
} from "@slotform/ui-core/variants";
import { useState } from "react";
import { Icon } from "../../atoms/icon/index.tsx";
import {
	Badge,
	ChipBadge,
	MarkBadge,
	StatusBadge,
	WarningBadge,
	WordsBadge,
} from "../../atoms/row/badges.tsx";
import { EndMark } from "../../atoms/row/marks.tsx";
import { RunText } from "../../lib/code.tsx";
import { useTouch } from "../../lib/media.ts";
import { follow } from "../../lib/navigate.ts";
import { Painted } from "../../lib/paint.tsx";
import { PartsLine } from "../../lib/parts-line.tsx";
import { Count } from "../count/index.tsx";
import { PictureTile } from "../image/base.tsx";
import { HeldPicker } from "../picker/base.tsx";

const HEAD = "flex flex-col";
// An overline part is a box that stands whole while it fits the line and wraps
// inside itself only where it alone is wider: the line breaks after a dot.
const PART = "inline-block max-w-full";
// The name draws whole: it wraps between its words.
const NAME = "min-w-0";
// A quiet fact (a mark with no words) stands at the end of the name's first
// line, as a row's stands in its end group: the name's row is a flex row of the
// name and the glyphs, each glyph in a box of the name's line height so it
// stays on the first line of a wrapped name, and it takes no line of the
// facts, whatever the facts hold.
const NAME_ROW = "flex items-start gap-gap";
const ASIDE = "flex items-center shrink-0 h-lh";
// The record name's view timeline: docs/architecture/ui-core/layout.md, "Record head".
const NAME_TIMELINE = "record-name";
const FACTS = "flex flex-wrap items-center";
const DESCRIPTION = "max-w-measure";
// A head with a picture is a row of the tile and the text column, which takes the rest.
const PICTURED = "flex items-start";
const COLUMN = "min-w-0 grow";
// A fact is a badge (`Badge`), one box that never breaks inside, a gap apart
// on the line (`BADGE_LINE`). A fact that acts keeps its own control: a pick is
// its picker's pill, and a fact that opens a sheet is the outlined pill with its
// chevron, so nothing outlined in the head is inert. A fact that links is a
// badge whose words are underlined, inside the hit box (`ITEM_FACT_HIT`) the
// target floor needs, the badge inside it carrying the washes. The pill and
// the hit box around it are one inline box.
const PILL = "inline-flex items-center min-w-0 max-w-full";
const WORDS = cn("truncate", FIGURES);
// A pick is its own control and its own pill (the picker's `fact` fit): one box,
// the state pill itself where the chosen option carries a state, never a pill
// inside a pill.
const PICK = "inline-flex min-w-0 max-w-full";

/** What a record's head holds besides its name: the parts that place the record and its facts. */
export interface ItemHeaderParts<V extends string | null = string> {
	/** The parts that place the record (its project, key, cycle), a text line, not badges, joined by a middle dot (each a short phrase, a dot inside one no more than its text; each part whole while it fits the line, the line breaking after a dot, never cut, on touch as on the desktop). A part that is a selection paints, and the head is inert, until its read lands. */
	overline?: readonly Datum<Run>[];
	/** The facts in a wrapping line of badges under the overline, each one fact (`RecordFact`: words, a status, a chip, what is wrong as `{ warning }`, a boolean mark, words that go to a route (a linked badge), words that open a sheet (an outlined pill with its chevron, since it acts), a status that moves as a pick whose options carry states (its own control pill), a count beside its word; a boolean mark with `words: false` is its glyph alone, named by the label and, on a pointer, its tooltip, standing at the end of the name's first line, so a quiet fact such as where the content came from takes no width and no line of the facts) (each string a short phrase; the facts line wraps between badges, none breaking inside, a fact too long for the line cut with an ellipsis inside its badge, a `{ quoted }` part whole, cut by its badge, a `{ code }` run in the mono). A status is a badge with its tone's mark inside, before its word. A fact that is a selection paints in its place (a status or a pick keeps its form, any other is a badge's filler), and the head is inert, until its read lands. */
	facts?: readonly Datum<RecordFact<V>>[];
	/** The record's description, under the facts at the reading measure (a sentence or a short paragraph; wraps): plain text, or runs of one text, so a machine name inside it is a `{ code }` run boxed in the mono (`["The server at ", { code: "10.0.0.4:8790" }, " lists routes that differ."]`). A selection paints a line in its place, and the head is inert, until its read lands; absent or empty, nothing is drawn. */
	description?: Datum<Run | Runs>;
	/** A picture of the record (a person's photo, a product shot), a square tile beside the head's text, at its top: painted while its `src` is a selection still to land, a skeleton while the bytes come, an `ImageOff` glyph in the meta ink where it failed or the address is empty (the `alt` its tooltip). `alt` says what it shows. */
	image?: { src: Datum<string>; alt: string };
}

// A fact is a block of the line, fading in if it came on its own once the
// header was drawn, held from the first render. A status is the Status's own.
function FactPart<V extends string | null>({
	fact,
	arrived,
}: {
	fact: RecordFact<V>;
	arrived: boolean;
}) {
	const [fades] = useState(arrived);
	// A fact that goes to a route is a linked badge: its words underlined, in the
	// hit box that gives it the target's size.
	if (typeof fact === "object" && "href" in fact)
		return (
			<a
				href={fact.href}
				onClick={follow}
				className={cn(ITEM_FACT_HIT, PILL, fades && BLOCK_IN)}
			>
				<Badge hit>
					<RunText runs={partRuns(fact.label)} fit="name" />
				</Badge>
			</a>
		);
	if (typeof fact === "object" && "onOpen" in fact)
		return (
			<BaseButton
				onClick={fact.onOpen}
				aria-haspopup="dialog"
				className={cn(ITEM_FACT_HIT, PILL, fades && BLOCK_IN)}
			>
				<OpenPill label={fact.label} />
			</BaseButton>
		);
	return (
		<span className={cn(PICK, fades && BLOCK_IN)}>
			<FactBadge fact={fact} />
		</span>
	);
}

// A fact that neither links nor opens: its own box on the line.
function FactBadge<V extends string | null>({ fact }: { fact: RecordFact<V> }) {
	if (typeof fact === "object" && "pick" in fact)
		return <HeldPicker {...fact.pick} fit="fact" />;
	// A status is a badge: its tone's mark inside, then its word, the tone's
	// where it brings none.
	if (isStatusFact(fact)) return <StatusBadge status={fact} />;
	// What is wrong: the warn glyph and its phrase, a badge.
	if (isWarningFact(fact)) return <WarningBadge warning={fact.warning} />;
	// A data value's tag: the family's dot (none for neutral) and its value.
	if (isChipFact(fact)) return <ChipBadge chip={fact} />;
	// A count is a badge: its word and its figure.
	if (typeof fact === "object" && "count" in fact)
		return (
			<Badge>
				{fact.label} <Count value={fact.count} />
			</Badge>
		);
	if (isMarkFact(fact))
		return wordless(fact) ? (
			<Badge glyph={<EndMark mark={fact} />} />
		) : (
			<MarkBadge mark={fact} />
		);
	// Every other kind of fact is told apart above: what is left is words.
	return <WordsBadge fact={fact as Run} />;
}

// A quiet fact beside the name: the glyph alone, fading in if it came on its
// own once the header was drawn, held from the first render.
function AsideMark({ mark, arrived }: { mark: RowMark; arrived: boolean }) {
	const [fades] = useState(arrived);
	return (
		<span className={cn(fades && BLOCK_IN)}>
			<EndMark mark={mark} />
		</span>
	);
}

// The pill of a fact that opens or links: its words, then a chevron at its end;
// the hover wash and the ring are the pill's, the hit box around it the caller's.
function OpenPill({ label }: { label: Run }) {
	return (
		<span
			className={cn(text({ role: "caption" }), ITEM_PILL, ITEM_PILL_ACT, PILL)}
		>
			<span className={WORDS}>
				<RunText runs={partRuns(label)} fit="name" />
			</span>
			<span className={ITEM_PILL_GLYPH}>
				<Icon name="ChevronRight" fit="meta" />
			</span>
		</span>
	);
}

// A fact that is not here, in the form its selection's shape says: the
// stand-in is no object, so a selection that gives the fact whole paints as
// a word.
function PaintedFact({ fact, at }: { fact: unknown; at: number }) {
	if (isStatusFact(fact))
		return (
			<span className={PICK}>
				<StatusBadge status={fact} painted />
			</span>
		);
	// A painted fact is its selection's sample, whose `pick` is the shape the
	// selector gives the fact.
	if (typeof fact === "object" && fact !== null && "pick" in fact)
		return (
			<span className={PICK}>
				<HeldPicker {...(fact.pick as OptionPick)} fit="fact" painted />
			</span>
		);
	return (
		<span className={PICK}>
			<Badge painted paint={{ role: "word", at }} />
		</span>
	);
}

// A record's name draws none where its read ended or it landed empty: the
// page's shape says why, and an empty heading would only be one for a screen
// reader to land on.
export function drawsNoName(name: Drawn<Run>): boolean {
	return name.painted ? !paints(name) : partText(name.value) === "";
}

/** A record's head: its place (the overline, led on touch by the trail of places the record lives in, which the bar holds on the desktop), its name and its facts, a pair apart; the bar holds the acts, so the head holds none. The name is the Pane's title, drawn whole and wrapping as the `h2` that names the Pane, its filler inside it while its read waits; a name that draws none leaves the head the overline and the facts. A name, a part or a fact that is a selection paints in its place, and the facts take no press, until its read lands. Outside the package's exports: a Pane draws it for its `record`. */
export function ItemHeaderBase<V extends string | null = string>({
	name: title,
	nameId,
	trail = [],
	overline: given = [],
	facts = [],
	description,
	image,
}: ItemHeaderParts<V> & {
	/** The labels of the places the record lives in, the nearest last: on touch, where the bar holds the name alone, they lead the overline's parts, so the trail stands once at every density. */
	trail?: readonly string[];
	/** The record's name: the Pane's title. */
	name: Datum<Run>;
	/** The id the name carries, which names the Pane. */
	nameId?: string;
}) {
	const [name] = useSelections([title]);
	// On touch the bar drops the trail for the name, so the overline leads with
	// it; a name whose read ended leaves the trail in the bar.
	const touch = useTouch();
	const named = !drawsNoName(name);
	const led = touch && named && trail.length > 0;
	// One subscription draws the overline's parts, then the facts, so every
	// value types as the union of both: the casts name the slice's own, a
	// `Run` in the overline's and a `RecordFact` in the facts'.
	const drawn = useSelections([...given, ...facts]);
	const [about] = useSelections([description]);
	// A part or a fact whose read ended draws nothing; the frame that holds the
	// read says why.
	const draws = (each: (typeof drawn)[number]) => !each.painted || paints(each);
	// A loaded part with no text draws nothing, so no separator dangles after
	// the part before it.
	const placed = drawn
		.slice(0, given.length)
		.filter(
			(each) => draws(each) && (each.painted || filled(each.value as Run)),
		);
	// An absent fact (a loaded part with no text) draws nothing: absence says
	// nothing.
	const stood = drawn
		.slice(given.length)
		.filter(
			(each) =>
				draws(each) &&
				(each.painted ||
					typeof each.value !== "string" ||
					filled(each.value as Run)) &&
				(each.painted || !isMarkFact(each.value) || says(each.value)),
		);
	const painted = drawn.some(paints) || paints(name) || paints(about);
	// A quiet fact stands beside the name where the head draws one; a head with
	// no name keeps it in the facts line.
	const aside = (each: (typeof stood)[number]) =>
		named && !each.painted && isMarkFact(each.value) && wordless(each.value);
	// A filter keeps no narrowing: `quiet` holds marks alone (`aside`).
	const quiet = stood.filter(aside);
	const line = stood.filter((each) => !aside(each));
	const arrived = useArrivals(
		stood.flatMap((fact) =>
			fact.painted ? [] : [factKey(fact.value as RecordFact<V>)],
		),
		!painted,
	);
	// The name is the Pane's heading in every form it draws: a waiting name
	// paints inside it, named by the waiting word since its filler is hidden,
	// so the page keeps its heading while the record loads.
	const words = useWords();
	const heading = named ? (
		<h2
			id={nameId}
			aria-label={name.painted ? words.waiting : undefined}
			className={cn(
				text({ role: "title" }),
				NAME,
				NAME_TIMELINE,
				quiet.length > 0 && "grow",
			)}
		>
			{name.painted ? (
				<Painted role="title" />
			) : isCode(name.value) ? (
				<code className={TITLE_CODE}>{name.value.code}</code>
			) : (
				<RunText runs={partRuns(name.value)} wraps fit="name" />
			)}
		</h2>
	) : null;
	// The overline is a text line read whole: its parts a middle dot apart, each
	// whole (`PART`), never cut, so a figure in it (an age, a key) is never read
	// as another; on touch the trail's places lead its parts. A part is one
	// part, a dot inside its string text: every separator is the line's.
	const parts = placed.flatMap((part, at) =>
		part.painted
			? [<Painted key={at} role="word" at={at} />]
			: factParts([part.value as Run]).map((runs, within) => (
					<RunText key={`${at}.${within}`} runs={runs} whole wraps fit="name" />
				)),
	);
	const overline = led ? [...trail, ...parts] : parts;
	const column = (
		<div className={cn(ITEM_HEADER, HEAD, image && COLUMN)}>
			{overline.length > 0 ? (
				<p className={ITEM_OVERLINE}>
					<PartsLine parts={overline} className={PART} />
				</p>
			) : null}
			{quiet.length > 0 ? (
				<div className={NAME_ROW}>
					{heading}
					<span className={cn(text({ role: "title" }), ASIDE)}>
						{quiet.map((fact) => (
							<AsideMark
								key={factKey(fact.value as RecordFact<V>)}
								mark={fact.value as RowMark}
								arrived={arrived.has(factKey(fact.value as RecordFact<V>))}
							/>
						))}
					</span>
				</div>
			) : (
				heading
			)}
			{line.length > 0 ? (
				// Only the facts take a press: none does until the head lands.
				<div inert={painted || undefined} className={cn(BADGE_LINE, FACTS)}>
					{line.map((fact, at) =>
						fact.painted ? (
							<PaintedFact key={at} fact={fact.value} at={at} />
						) : (
							<FactPart
								key={factKey(fact.value as RecordFact<V>)}
								fact={fact.value as RecordFact<V>}
								arrived={arrived.has(factKey(fact.value as RecordFact<V>))}
							/>
						),
					)}
				</div>
			) : null}
			{paints(about) ? (
				<p className={cn(text({ role: "body" }), DESCRIPTION)}>
					<Painted role="sentence" />
				</p>
			) : !about.painted &&
				about.value !== undefined &&
				partText(about.value) !== "" ? (
				<p className={cn(text({ role: "body" }), DESCRIPTION)}>
					<RunText runs={partRuns(about.value)} whole />
				</p>
			) : null}
		</div>
	);
	return image === undefined ? (
		column
	) : (
		<div className={cn(ITEM_HEADER_PICTURE, PICTURED)}>
			<PictureTile
				src={image.src}
				alt={image.alt}
				fit="thumb"
				box={undefined}
			/>
			{column}
		</div>
	);
}
