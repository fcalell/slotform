import type { Offered } from "@slotform/ui-core/acts";
import { cn } from "@slotform/ui-core/cn";
import type { LinkAct } from "@slotform/ui-core/descriptors";
import { useOffer } from "@slotform/ui-core/react/acts";
import type { Datum } from "@slotform/ui-core/read";
import {
	CARD_PART,
	EMPTY_LINE,
	EMPTY_PART,
	EMPTY_SENTENCE,
	text,
} from "@slotform/ui-core/roster/shared";
import { use } from "react";
import { Icon } from "../old/atoms/icon/index.tsx";
import { ActFace } from "../old/components/button/face.tsx";
import type { Act } from "./act.ts";
import { PageTitle } from "./container.ts";

/** Where an empty state stands: `part` inside the card whose rows it stands for (a Section's sheet, a Form's, a Sheet's body), at the card's inset; `frame` on a card of its own (a Section's or a Pane's body). */
export type EmptyFit = "part" | "frame";

const FILL = "grow";
const MARK = "inline-flex items-center shrink-0 text-danger";
const ACT = "w-full max-w-empty";

/** What a frame says when the read it holds is empty: the sentence, and the act that makes the first one. It stands only for the frame's own read, so a frame given none has no empty state. */
export interface Empty {
	/** What is missing and what the act makes (a sentence; wraps). A selection (a pick of the read the frame holds) draws once it lands, the generic sentence until then. */
	sentence: Datum<string>;
	/** The way to make the first one: an act that runs, or a `{ label, href }` that goes to a route (an anchor), either drawn as the create act; its `blocked` may be a selection (`ability(...).at(...)`), the act painting while it waits. */
	act?: Offered<Act | LinkAct>;
}

/** The empty state every empty `Pane`, `Section` and collection, a failed read and a missing one draw: one sentence in the meta ink at the body role over its act as an outlined button across a column at the empty width, both centred, at a card's inset: inside the card it stands for, or on a card of its own. */
export function EmptyBase(props: {
	fit: EmptyFit;
	tone: "rest" | "failed" | "missing";
	sentence?: string;
	act?: Empty["act"];
	fill?: boolean;
	headed?: boolean;
}) {
	const { drawn, given } = useOffer<Act | LinkAct>(props.act);
	const headed =
		(props.tone === "missing" || (props.tone === "failed" && props.headed)) &&
		use(PageTitle) === undefined;
	const Heading = "h2" as const;
	const look = cn(text({ role: "body" }), EMPTY_SENTENCE);
	const sentence =
		props.sentence === undefined ? null : headed ? (
			<Heading className={look}>{props.sentence}</Heading>
		) : (
			<span className={look}>{props.sentence}</span>
		);
	return (
		<div
			className={cn(
				EMPTY_LINE,
				props.fit === "part" ? EMPTY_PART : CARD_PART,
				props.fill && FILL,
			)}
		>
			{props.tone === "failed" ? (
				<span className={MARK}>
					<Icon name="CircleAlert" fit="control" />
				</span>
			) : null}
			{sentence}
			{drawn ? (
				<div className={ACT}>
					<ActFace act={given} kind="secondary" fit="field" />
				</div>
			) : null}
		</div>
	);
}
