import type { LinkAct } from "@slotform/ui-core/descriptors";
import { useWords } from "@slotform/ui-core/react/words";
import { trailEnds } from "@slotform/ui-core/route";
import { filled } from "@slotform/ui-core/tokens";
import { use } from "react";
import { BackRoute, PlaceTrail } from "../../../lib/container.ts";
import { EmptyBase, type EmptyFit } from "../../../lib/empty.tsx";

function useBackAct(): LinkAct | undefined {
	const words = useWords();
	const screen = use(BackRoute);
	const place = trailEnds(use(PlaceTrail)).here?.route;
	const href = screen ?? place;
	if (href === undefined) return undefined;
	return { label: words.back, href };
}

/** The missing shape every read that answers not found draws, and the page for an address nothing serves. */
export function MissingBase(props: {
	/** Where its form stands (`frame`, the default). */
	fit?: EmptyFit;
	/** Offers the Pane's way back; a Pane's own frame sets it, any other frame says the sentence alone. */
	headed?: boolean;
	/** The kind of record, wording the sentence (a word). */
	noun?: string;
	/** Replaces the sentence (a sentence; wraps). */
	sentence?: string;
	/** The link it offers, in place of the way back. */
	act?: LinkAct;
	/** Fills the box it stands in with its line. */
	fill?: boolean;
}) {
	const words = useWords();
	const back = useBackAct();
	return (
		<EmptyBase
			fit={props.fit ?? "frame"}
			tone="missing"
			sentence={
				props.sentence ??
				(props.noun === undefined
					? words.missing
					: filled(words.missingNoun, { noun: props.noun }))
			}
			act={props.act ?? (props.headed ? back : undefined)}
			fill={props.fill}
		/>
	);
}
