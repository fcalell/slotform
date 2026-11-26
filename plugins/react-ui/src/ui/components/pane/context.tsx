import { cn } from "@slotform/ui-core/cn";
import { groupsOf, pickCurrent } from "@slotform/ui-core/pick";
import { useOptions } from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import { endedReason } from "@slotform/ui-core/read";
import type { Tone } from "@slotform/ui-core/tokens";
import { PAGE_CONTEXT } from "@slotform/ui-core/variants";
import { type ReactNode, useState } from "react";
import type { MenuEntry } from "../../lib/act.ts";
import type { MenuOpens } from "../menu/base.tsx";
import {
	isSet,
	labelThenValue,
	PickerView,
	useHeldPick,
} from "../picker/base.tsx";
import type { PickOneProps } from "../picker/index.tsx";

// The title keeps its floor against the context pick: the pick keeps its
// content up to three fifths of the row (`PAGE_CONTEXT`) and less where the
// title's two fifths need the room, its label then truncating, the dot and the
// chevron whole. The pill stands in the bar from `contextWhole` of the Pane
// (`context-whole:`), where the row holds the title's floor, the pill whole
// and the acts; below it the pick is the first row of More, which appears for
// it where the bar has none. Both forms are drawn and the container query
// shows one: docs/architecture/ui-core/layout.md, "Bar".
const PILL = "hidden context-whole:flex min-w-0";

/** More's part in the folded form: the pick's row and the acts that lead the menu's own (the options read's Retry). */
export interface Folded {
	opens: MenuOpens;
	lead: readonly MenuEntry[];
}

/** A Pane bar's context pick in both its forms, over one draft and one read of its options: the pill, and the row of More it is below `contextWhole`, which reads "label: chosen" and opens the same list against More's trigger; the row stands blocked with the reason where the options' read or the value's ended, a failed read's Retry leading More. `children` draws the bar's end, handed More's part. Outside the package's exports. */
export function ContextPick(props: {
	context: Omit<PickOneProps<string | null>, "fit">;
	state?: Tone;
	children: (folded: Folded) => ReactNode;
}) {
	const { context, state } = props;
	const words = useWords();
	const listed = useOptions(context.options);
	const held = useHeldPick<string | null>(context.value, context.onChange);
	const [picking, setPicking] = useState<{ from?: HTMLElement }>();
	const { drawn } = listed;
	const value =
		held.draft.painted || isSet(held.draft.value)
			? undefined
			: held.draft.value;
	const chosen = drawn.painted
		? undefined
		: pickCurrent(
				groupsOf(drawn.value).flatMap((group) => group.options),
				value,
				false,
			);
	// The options' read ending blocks the row before the value's does: with
	// no options there is nothing to choose, whatever the value.
	const optionsEnded = drawn.painted ? drawn.phase : undefined;
	const blocked =
		endedReason(words, optionsEnded) ?? endedReason(words, held.draft.endedBy);
	const folded: Folded = {
		opens: {
			label: chosen ? labelThenValue(context.label, chosen) : context.label,
			blocked,
			onOpen: (from) => setPicking({ from: from ?? undefined }),
		},
		lead:
			optionsEnded === "failed"
				? [{ label: words.retry, icon: "RotateCw", onAct: listed.retry }]
				: [],
	};
	return (
		<>
			<span className={cn(PILL, PAGE_CONTEXT)}>
				<PickerView<string | null>
					draft={held.draft}
					onChange={held.onChange}
					listed={listed}
					label={context.label}
					placeholder={context.placeholder}
					act={context.act}
					fit="pill"
					state={state}
					opens={{
						open: picking !== undefined,
						set: (open) => setPicking(open ? {} : undefined),
						from: picking?.from,
					}}
				/>
			</span>
			{props.children(folded)}
		</>
	);
}
