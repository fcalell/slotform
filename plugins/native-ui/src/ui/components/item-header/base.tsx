import { factReach } from "@slotform/ui-core/chart";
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
	isMarkFact,
	isStatusFact,
	says,
	wordless,
} from "@slotform/ui-core/list-state";
import { useArrivals } from "@slotform/ui-core/react/arrive";
import { useSelections } from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import { type Datum, paints } from "@slotform/ui-core/read";
import {
	filled,
	isRun,
	META_TAIL,
	partRuns,
	partText,
} from "@slotform/ui-core/runs";
import {
	BADGE_LINE,
	ITEM_FACT,
	ITEM_HEADER,
	ITEM_HEADER_PICTURE,
	ITEM_OVERLINE,
	text,
	WORD_ACT,
} from "@slotform/ui-core/variants";
import { Fragment } from "react";
import { Pressable, Text as RNText, View } from "react-native";
import { Icon } from "../../atoms/icon";
import { Badge, BadgeWords, FactBadge } from "../../atoms/row/badges";
import { EndMark } from "../../atoms/row/marks";
import { RunText } from "../../lib/code";
import { useTokenPx } from "../../lib/container";
import { badgesOf } from "../../lib/facts";
import { Ink } from "../../lib/ink";
import { blockIn, FadingView } from "../../lib/motion";
import { navigate, useWarm } from "../../lib/navigate";
import { clipWhen, inertProps, Painted, PaintText } from "../../lib/paint";
import { Strut } from "../../lib/strut";
import { PictureTile } from "../image/base";
import { HeldPicker } from "../picker/base";

// A quiet fact (a mark with no words) stands at the end of the name's first
// line, as a row's stands in its end group: the name's row is the name and the
// glyphs, each glyph beside a strut of the name's line height so it stays on the
// first line of a wrapped name, and it takes no line of the facts, whatever the
// facts hold.
const NAME_ROW = "flex-row items-start gap-gap";
const ASIDE = "flex-row items-center shrink-0";
// The facts line: badges (`BADGE_LINE`) and a pick, whole, wrapping to the next
// line a badge's gap apart. A pick, which acts, keeps its target-height hit box
// and reaches past the line's text line above and below it (`factReach`, in px:
// the phone has no `lh` unit), so the line holds the meta line's height whichever
// kinds of fact it carries; a fact that opens a sheet is a control of the same
// kind, and a linked badge takes the same reach as a hit slop (`Badge`).
const FACTS = "flex-row items-center";
function useFactReach() {
	return {
		marginVertical: -factReach(
			useTokenPx("--spacing-target"),
			useTokenPx("--leading-meta"),
		),
	};
}
// A pick in the facts line pulls back at its start as well as its end, so its
// dot and word sit where a plain fact's would.
const PICK = "flex-row -ms-gap";
// A fact that opens a sheet acts: it washes at the press and pulls back at its
// start as a pick does.
const OPEN = "flex-row items-center active:bg-wash-press -ms-gap";
// A head with a picture is a row of the tile and the text column, which takes the rest.
const PICTURED = "flex-row items-start";
const COLUMN = "min-w-0 shrink grow";
/** What a record's head holds besides its name: the parts that place the record and its facts. */
export interface ItemHeaderParts {
	/** The parts that place the record: one line of text, a middle dot between the parts, cut with an ellipsis at its end (each a short phrase). A part that is a selection paints, and the head takes no touch, until its read lands. */
	overline?: readonly Datum<Run>[];
	/** The facts in a wrapping line under the overline, each one fact a badge (`RecordFact`: words, a status, a chip, what is wrong as `{ warning }`, a boolean mark, words that go to a route as a linked badge (underlined, no chevron), a count beside its word; words that open a sheet are a control of their own with a chevron, and a status that moves is a pick whose options carry states, a control too, not a badge; a boolean mark with `words: false` is its glyph alone, named by its label, standing at the end of the name's first line) (each string a short phrase: the line wraps between badges, never inside one, a badge wider than the line is cut inside itself, a `{ quoted }` part is whole, cut by its badge). A fact that is a selection paints in its place (a status or a pick keeps its form, any other is a word), and the head takes no touch, until its read lands. */
	facts?: readonly Datum<RecordFact>[];
	// A picture of the record (a person's photo, a product shot), a square tile
	// beside the head's text, at its top: painted while its `src` is a selection
	// still to land, a skeleton while the bytes come, an `ImageOff` glyph in the
	// meta ink where it failed or the address is empty. `alt` says what it shows.
	image?: { src: Datum<string>; alt: string };
}

function FactPart({
	fact,
	entering,
}: {
	fact: RecordFact;
	entering?: ReturnType<typeof blockIn>;
}) {
	const warm = useWarm();
	const words = useWords();
	const REACH = useFactReach();
	// Words that go to a route: a linked badge, its words underlined and no
	// chevron, its hit reaching the touch target.
	if (typeof fact === "object" && "href" in fact && "label" in fact) {
		const { label, href } = fact;
		return (
			<Badge
				name={partText(label)}
				entering={entering}
				press={{
					onPressIn: () => warm(href),
					onPress: () => navigate(href),
				}}
			>
				<BadgeWords underline>
					<RunText runs={partRuns(label)} fit="name" />
				</BadgeWords>
			</Badge>
		);
	}
	// Words that open a sheet act, as a pick does: their own control pill with
	// a chevron, not a badge.
	if (typeof fact === "object" && "onOpen" in fact && "label" in fact)
		return (
			<FadingView entering={entering}>
				<Pressable
					accessibilityRole="button"
					onPress={fact.onOpen}
					style={REACH}
					className={cn(WORD_ACT, ITEM_FACT, OPEN)}
				>
					<RNText className={cn(text({ role: "meta" }), "shrink")}>
						<RunText runs={partRuns(fact.label)} fit="name" />
					</RNText>
					<Ink.Provider value="ink-meta">
						<Icon name="ChevronRight" fit="meta" />
					</Ink.Provider>
				</Pressable>
			</FadingView>
		);
	// A status that moves: a control of its own, not a badge.
	if (typeof fact === "object" && "pick" in fact)
		return (
			<FadingView entering={entering}>
				<View style={REACH} className={PICK}>
					<HeldPicker {...fact.pick} fit="row" />
				</View>
			</FadingView>
		);
	// A count beside its word: one badge, read as both.
	if (typeof fact === "object" && "count" in fact)
		return (
			<Badge name={`${fact.label} ${fact.count}`} entering={entering}>
				<BadgeWords>{`${fact.label} ${fact.count}`}</BadgeWords>
			</Badge>
		);
	// A mark with no words, in a head with no name to stand beside.
	if (isMarkFact(fact) && wordless(fact))
		return (
			<FadingView entering={entering}>
				<EndMark mark={fact} />
			</FadingView>
		);
	// Every other fact is a badge of the row's own reading.
	const [spec] = badgesOf({
		facts: [fact],
		word: (tone) => words[tone],
	}).badges;
	return spec ? <FactBadge spec={spec} entering={entering} /> : null;
}

// A fact that is not here, in the form its selection's shape says: the
// placeholder is no object, so a selection that gives the fact whole paints as
// a word. A status keeps its form, its box and a word's filler, and a pick its
// control.
function PaintedFact({ fact, at }: { fact: unknown; at: number }) {
	const REACH = useFactReach();
	// A fact with a `pick` is a status that moves (`{ pick: OptionPick }`).
	if (typeof fact === "object" && fact !== null && "pick" in fact)
		return (
			<View style={REACH} className={PICK}>
				<HeldPicker {...(fact.pick as OptionPick)} fit="row" painted />
			</View>
		);
	const [spec] = badgesOf({
		facts: [fact],
		word: () => "",
		fillers: true,
		painted: isStatusFact(fact),
	}).badges;
	return spec ? <FactBadge spec={spec} at={at} /> : null;
}

// A record's head: its place (the overline), its name and its facts, a pair
// apart; the bar holds the acts, so the head holds none. The name is the Pane's
// title, drawn whole and wrapping as the screen's header; given none, the head
// is the overline and the facts. A name, a part or a fact that is a selection
// paints in its place, and the head takes no touch, until its read lands.
// Outside the package's exports: a Pane draws it for its `record`, and
// `ItemHeaderBase` is the head with no name.
export function ItemHeaderBase({
	name: title,
	overline = [],
	facts = [],
	image,
}: ItemHeaderParts & {
	// The record's name: the Pane's title.
	name?: Datum<Run>;
}) {
	const [name] = useSelections([title]);
	const drawn = useSelections([...overline, ...facts]);
	// A part or a fact whose read ended draws nothing; the frame that holds the
	// read says why.
	const draws = (each: (typeof drawn)[number]) => !each.painted || paints(each);
	// A loaded part with no text draws nothing, so no separator dangles after
	// the part before it. The overline's slice holds its parts, each a run.
	const placed = drawn
		.slice(0, overline.length)
		.filter(
			(each) =>
				draws(each) &&
				(each.painted || (isRun(each.value) && filled(each.value))),
		);
	const stood = drawn.slice(overline.length).filter(
		(each) =>
			draws(each) &&
			// A mark that does not hold (a ring that is false) says no fact.
			(each.painted || !isMarkFact(each.value) || says(each.value)),
	);
	const painted = drawn.some(paints) || paints(name);
	// A quiet fact stands beside the name where the head draws one; a head with
	// no name keeps it in the facts line.
	const named = title !== undefined && (!name.painted || paints(name));
	const aside = (each: (typeof stood)[number]) =>
		named && !each.painted && isMarkFact(each.value) && wordless(each.value);
	// A quiet fact passed `aside`: drawn, and a mark.
	const quiet = stood.filter(aside);
	const line = stood.filter((each) => !aside(each));
	// A fact that came on its own once the header was drawn is a block that fades
	// in as it mounts.
	const arrived = useArrivals(
		stood.flatMap((fact) => (fact.painted ? [] : [factKey(fact.value)])),
		!painted,
	);
	// A head that is `named` was given its title, so its value is a run.
	const heading = named ? (
		<PaintText
			fills="title"
			painted={name.painted}
			accessibilityRole="header"
			{...clipWhen(painted)}
			className={cn(
				text({ role: "heading" }),
				quiet.length > 0 && "min-w-0 flex-1",
			)}
		>
			{name.painted ? (
				<Painted role="title" />
			) : (
				<RunText runs={partRuns(name.value as Run)} fit="name" />
			)}
		</PaintText>
	) : null;
	const column = (
		<View {...inertProps(painted)} className={cn(ITEM_HEADER, image && COLUMN)}>
			{placed.length > 0 ? (
				// The overline is one text read whole, a middle dot after each part but
				// the last, the line breaking after a dot and each part whole while it
				// fits (`wholePart`), so a figure in it is never cut: on the phone as on
				// the web. A part that waits is its filler, so the waiting shape is the
				// loaded one painted.
				<PaintText
					fills="word"
					painted={placed.some((part) => part.painted)}
					className={ITEM_OVERLINE}
				>
					{placed.map((part, at) => (
						<Fragment key={at}>
							{at === 0 ? null : META_TAIL}
							{part.painted ? (
								<Painted role="word" at={at} />
							) : (
								<RunText
									runs={wholePart(partRuns(part.value as Run))}
									fit="name"
								/>
							)}
						</Fragment>
					))}
				</PaintText>
			) : null}
			{quiet.length > 0 ? (
				<View className={NAME_ROW}>
					{heading}
					<View className={ASIDE}>
						<Strut role="heading" />
						{quiet.map((fact) => (
							<FadingView
								key={factKey(fact.value as RecordFact)}
								entering={
									arrived.has(factKey(fact.value as RecordFact))
										? blockIn()
										: undefined
								}
							>
								<EndMark mark={fact.value as RowMark} />
							</FadingView>
						))}
					</View>
				</View>
			) : (
				heading
			)}
			{line.length > 0 ? (
				<View className={cn(BADGE_LINE, FACTS)}>
					{line.map((fact, at) =>
						fact.painted ? (
							<PaintedFact key={at} fact={fact.value} at={at} />
						) : (
							<FactPart
								key={factKey(fact.value)}
								fact={fact.value}
								entering={
									arrived.has(factKey(fact.value)) ? blockIn() : undefined
								}
							/>
						),
					)}
				</View>
			) : null}
		</View>
	);
	return image === undefined ? (
		column
	) : (
		<View className={cn(ITEM_HEADER_PICTURE, PICTURED)}>
			<PictureTile
				src={image.src}
				alt={image.alt}
				fit="thumb"
				box={undefined}
			/>
			{column}
		</View>
	);
}

// A part's own spaces and hyphens take no break, so the line breaks only
// after a dot (`META_TAIL`) while the part fits; a part wider than the line
// breaks where the text engine must. React Native has no inline box to hold a
// part whole, so its text carries the binding: a no-break space for each
// space and a word joiner after each hyphen.
function wholePart(runs: Runs): Runs {
	return runs.map((run) =>
		typeof run === "string"
			? run.replaceAll(" ", " ").replaceAll("-", "-⁠")
			: run,
	);
}
