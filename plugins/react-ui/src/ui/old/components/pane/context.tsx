import { cn } from "@slotform/ui-core/cn";
import { groupsOf, pickCurrent } from "@slotform/ui-core/pick";
import { useOptions } from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import { endedReason } from "@slotform/ui-core/read";
import { PAGE_CONTEXT } from "@slotform/ui-core/roster/pane";
import type { Tone } from "@slotform/ui-core/tokens";
import { type ReactNode, useState } from "react";
import { type MenuEntry, useHeldDraft } from "../../../lib/act.ts";
import { StatusDot } from "../../atoms/status/dot.tsx";
import { isSet, labelThenValue, PickBody } from "../picker/body.tsx";
import { FieldTrigger } from "../picker/field.tsx";
import type { PickOneProps } from "../picker/index.tsx";

const PILL = "hidden context-whole:flex min-w-0";

function expandedTrigger(): HTMLElement | undefined {
	const all = document.querySelectorAll<HTMLElement>(
		'[aria-expanded="true"]:is([aria-haspopup], [role="combobox"])',
	);
	return all.item(all.length - 1) ?? undefined;
}

/** More's part in the folded form: the acts that lead the menu's own, the pick's row ("label: chosen", opening the context's list against More's trigger, blocked with the reason) and the options read's Retry. */
export interface Folded {
	/** The acts that lead More's own menu. */
	lead: readonly MenuEntry[];
}

/** A Pane bar's context pick in both its forms, over one draft and one read of its options: the pill, and the row of More it is below `contextWhole`, which reads "label: chosen" and opens the same list against More's trigger; the row stands blocked with the reason where the options' read or the value's ended, a failed read's Retry leading More. */
export function ContextPick(props: {
	context: Omit<PickOneProps<string | null>, "fit">;
	state?: Tone;
	children: (folded: Folded) => ReactNode;
}) {
	const { context, state } = props;
	const words = useWords();
	const listed = useOptions(context.options);
	const draft = useHeldDraft<
		string | null | readonly (string | null)[] | undefined
	>(context.value);
	const [picking, setPicking] = useState<{ from?: HTMLElement }>();
	const { drawn } = listed;
	const value = draft.painted || isSet(draft.value) ? undefined : draft.value;
	const chosen = drawn.painted
		? undefined
		: pickCurrent(
				groupsOf(drawn.value).flatMap((group) => group.options),
				value,
				false,
			);
	const optionsEnded = drawn.painted ? drawn.phase : undefined;
	const blocked =
		endedReason(words, optionsEnded) ?? endedReason(words, draft.endedBy);
	const folded: Folded = {
		lead: [
			{
				key: "context",
				label: chosen ? labelThenValue(context.label, chosen) : context.label,
				blocked,
				onAct: () => setPicking({ from: expandedTrigger() }),
			},
			...(optionsEnded === "failed"
				? [
						{
							key: "context-retry",
							label: words.retry,
							icon: "RotateCw" as const,
							onAct: listed.retry,
						},
					]
				: []),
		],
	};
	return (
		<>
			<span className={cn(PILL, PAGE_CONTEXT)}>
				<PickBody<string | null>
					draft={draft}
					onChange={context.onChange}
					listed={listed}
					label={context.label}
					act={context.act}
					line="mark"
					opens={{
						open: picking !== undefined,
						set: (open) => setPicking(open ? {} : undefined),
						from: picking?.from,
					}}
					trigger={(face) => (
						<FieldTrigger
							face={face}
							label={context.label}
							hint={context.placeholder ?? context.label}
							fit="pill"
							lead={state ? <StatusDot tone={state} /> : null}
						/>
					)}
				/>
			</span>
			{props.children(folded)}
		</>
	);
}
