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
	ITEM_FACT_HIT,
	ITEM_PILL,
	ITEM_PILL_ACT,
	ITEM_PILL_GLYPH,
} from "@slotform/ui-core/roster/item-header";
import {
	ITEM_HEADER,
	ITEM_HEADER_PICTURE,
	TITLE_CODE,
} from "@slotform/ui-core/roster/pane";
import { ITEM_PILL_HEAD } from "@slotform/ui-core/roster/picker";
import { BADGE_LINE } from "@slotform/ui-core/roster/row";
import {
	BLOCK_IN,
	CENTRED_INLINE,
	FIGURES,
	text,
} from "@slotform/ui-core/roster/shared";
import { filled, isCode, partRuns, partText } from "@slotform/ui-core/runs";
import { type ReactNode, useState } from "react";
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
import { follow } from "../../lib/navigate.ts";
import { Painted } from "../../lib/paint.tsx";
import { Count } from "../count/index.tsx";
import { PictureTile } from "../image/base.tsx";
import { HeldPick } from "../picker/body.tsx";
import { RowTrigger } from "../picker/row.tsx";

const HEAD = "flex flex-col";
const NAME = "min-w-0";
const NAME_ROW = "flex items-start gap-gap";
const ASIDE = "flex items-center shrink-0 h-lh";
const FACTS = "flex flex-wrap items-center";
const DESCRIPTION = "max-w-measure";
const PICTURED = "flex items-start";
const COLUMN = "min-w-0 grow";
const WORDS = cn("truncate", FIGURES);
const PICK = "inline-flex min-w-0 max-w-full";

/** A record's name that is a code, in the mono. Outside the package's exports. */
export const codeName = (code: string) => (
	<code className={TITLE_CODE}>{code}</code>
);

/** What a record's head holds: a heading of its own, its facts, its description and its picture. */
export interface ItemHeaderParts<V extends string | null = string> {
	/** A heading of the record's own over its facts (a short phrase; wraps), for a record that says more than its name, which the Pane's bar holds. */
	title?: Datum<Run>;
	/** The facts in a wrapping line of badges, each one `RecordFact` (a short phrase; a boolean mark with `words: false` is its glyph alone, beside the head's `title` where it gives one). */
	facts?: readonly Datum<RecordFact<V>>[];
	/** The record's description, under the facts at the reading measure (a sentence or a short paragraph; wraps); a `{ code }` run draws in the mono. */
	description?: Datum<Run | Runs>;
	/** A picture of the record (a photo, a product shot), a square tile beside the head's text; `alt` is its tooltip. */
	image?: {
		/** The picture's address. */
		src: Datum<string>;
		/** The picture's tooltip, which names it. */
		alt: string;
	};
}

function FactPart<V extends string | null>({
	fact,
	arrived,
}: {
	fact: RecordFact<V>;
	arrived: boolean;
}) {
	const [fades] = useState(arrived);
	if (typeof fact === "object" && "href" in fact)
		return (
			<a
				href={fact.href}
				onClick={follow}
				className={cn(ITEM_FACT_HIT, CENTRED_INLINE, fades && BLOCK_IN)}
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
				className={cn(ITEM_FACT_HIT, CENTRED_INLINE, fades && BLOCK_IN)}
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

const FACT_PILL = { hit: ITEM_FACT_HIT, look: ITEM_PILL_HEAD };

function FactPick<V extends string | null>(props: {
	pick: OptionPick<V>;
	painted?: boolean;
}) {
	const { pick } = props;
	return (
		<HeldPick<V>
			{...pick}
			trigger={(face) => (
				<RowTrigger
					face={{ ...face, painted: face.painted || props.painted === true }}
					label={pick.label}
					placeholder={pick.placeholder}
					fact={FACT_PILL}
				/>
			)}
		/>
	);
}

function FactBadge<V extends string | null>({ fact }: { fact: RecordFact<V> }) {
	if (typeof fact === "object" && "pick" in fact)
		return <FactPick pick={fact.pick} />;
	if (isStatusFact(fact)) return <StatusBadge status={fact} />;
	if (isWarningFact(fact)) return <WarningBadge warning={fact.warning} />;
	if (isChipFact(fact)) return <ChipBadge chip={fact} />;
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
	return <WordsBadge fact={fact as Run} />;
}

function AsideMark({ mark, arrived }: { mark: RowMark; arrived: boolean }) {
	const [fades] = useState(arrived);
	return (
		<span className={cn(fades && BLOCK_IN)}>
			<EndMark mark={mark} />
		</span>
	);
}

function OpenPill({ label }: { label: Run }) {
	return (
		<span
			className={cn(
				text({ role: "caption" }),
				ITEM_PILL,
				ITEM_PILL_ACT,
				CENTRED_INLINE,
			)}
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

function PaintedFact({ fact, at }: { fact: unknown; at: number }) {
	if (isStatusFact(fact))
		return (
			<span className={PICK}>
				<StatusBadge status={fact} painted />
			</span>
		);
	if (typeof fact === "object" && fact !== null && "pick" in fact)
		return (
			<span className={PICK}>
				<FactPick pick={fact.pick as OptionPick} painted />
			</span>
		);
	return (
		<span className={PICK}>
			<Badge painted paint={{ role: "word", at }} />
		</span>
	);
}

export function drawsNoName(name: Drawn<Run>): boolean {
	return name.painted ? !paints(name) : partText(name.value) === "";
}

/** A record's head: its heading where it gives one, its facts and its description, a pair apart; the bar holds the record's name and the acts, so the head holds neither. */
export function ItemHeaderBase<V extends string | null = string>({
	title = "",
	facts = [],
	description,
	image,
}: ItemHeaderParts<V>) {
	const [name] = useSelections([title]);
	const named = !drawsNoName(name);
	const factDrawn = useSelections(facts);
	const [about] = useSelections([description]);
	const draws = (each: Drawn<unknown>) => !each.painted || paints(each);
	const stood = factDrawn.filter(
		(each) =>
			draws(each) &&
			(each.painted || typeof each.value !== "string" || filled(each.value)) &&
			(each.painted || !isMarkFact(each.value) || says(each.value)),
	);
	const painted = factDrawn.some(paints) || paints(name) || paints(about);
	type Stood = (typeof stood)[number];
	const aside = (
		each: Stood,
	): each is Stood & { painted: false; value: RowMark } =>
		named && !each.painted && isMarkFact(each.value) && wordless(each.value);
	const quiet = stood.filter(aside);
	const line = stood.filter((each) => !aside(each));
	const arrived = useArrivals(
		stood.flatMap((fact) => (fact.painted ? [] : [factKey(fact.value)])),
		!painted,
	);
	const words = useWords();
	const headingText = () => {
		if (name.painted) return <Painted role="title" />;
		if (isCode(name.value)) return codeName(name.value.code);
		return <RunText runs={partRuns(name.value)} wraps fit="name" />;
	};
	const heading = named ? (
		<h2
			aria-label={name.painted ? words.waiting : undefined}
			className={cn(text({ role: "title" }), NAME, quiet.length > 0 && "grow")}
		>
			{headingText()}
		</h2>
	) : null;
	let described: ReactNode = null;
	if (paints(about)) described = <Painted role="sentence" />;
	else if (
		!about.painted &&
		about.value !== undefined &&
		partText(about.value) !== ""
	)
		described = <RunText runs={partRuns(about.value)} whole />;
	const column = (
		<div className={cn(ITEM_HEADER, HEAD, image && COLUMN)}>
			{quiet.length > 0 ? (
				<div className={NAME_ROW}>
					{heading}
					<span className={cn(text({ role: "title" }), ASIDE)}>
						{quiet.map((fact) => (
							<AsideMark
								key={factKey(fact.value)}
								mark={fact.value}
								arrived={arrived.has(factKey(fact.value))}
							/>
						))}
					</span>
				</div>
			) : (
				heading
			)}
			{line.length > 0 ? (
				<div inert={painted || undefined} className={cn(BADGE_LINE, FACTS)}>
					{line.map((fact, at) =>
						fact.painted ? (
							<PaintedFact key={at} fact={fact.value} at={at} />
						) : (
							<FactPart
								key={factKey(fact.value)}
								fact={fact.value}
								arrived={arrived.has(factKey(fact.value))}
							/>
						),
					)}
				</div>
			) : null}
			{described === null ? null : (
				<p className={cn(text({ role: "body" }), DESCRIPTION)}>{described}</p>
			)}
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
