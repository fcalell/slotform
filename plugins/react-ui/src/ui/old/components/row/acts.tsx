import type { Offered } from "@slotform/ui-core/acts";
import type { IconLinkAct } from "@slotform/ui-core/descriptors";
import { useMoreMenu, useOffer } from "@slotform/ui-core/react/acts";
import { ReasonHostContext } from "@slotform/ui-core/react/reason";
import { useTouched } from "@slotform/ui-core/react/touched";
import { useWords } from "@slotform/ui-core/react/words";
import { isSelection } from "@slotform/ui-core/read";
import { pressStands } from "@slotform/ui-core/reason";
import { useMemo } from "react";
import type { IconAct, MenuEntry } from "../../../lib/act.ts";
import { PaintedAct } from "../../atoms/button/glyph.tsx";
import { Reason } from "../../atoms/button/reason.tsx";
import { IconActFace } from "../button/face.tsx";
import { MenuBase } from "../menu/base.tsx";

/** Whether the row has a more act to draw: a selection may still answer none, the box standing meanwhile. */
export function hasMore(more: Offered<readonly MenuEntry[] | undefined>) {
	return isSelection(more) || Boolean(more?.length);
}

export function PaintedMore({ named }: { named: string }) {
	const words = useWords();
	return (
		<MenuBase
			label={`${words.more} ${named}`}
			title={named}
			items={[]}
			painted
		/>
	);
}

export function RowAct(props: {
	act: Offered<IconAct | IconLinkAct | undefined>;
	stand?: (reason: string) => void;
	tabIndex?: -1;
}) {
	const { act, stand, tabIndex } = props;
	const { waits, given, blocked } = useOffer(act);
	const host = useMemo(
		() =>
			blocked === undefined || stand === undefined
				? undefined
				: () => stand(blocked),
		[blocked, stand],
	);
	if (waits) return <PaintedAct />;
	if (!given) return null;
	return (
		<ReasonHostContext value={host}>
			<IconActFace act={given} tabIndex={tabIndex} />
		</ReasonHostContext>
	);
}

export function ActLine(props: {
	act: Offered<IconAct | IconLinkAct | undefined>;
	stood: string | undefined;
}) {
	const { blocked } = useOffer(props.act);
	const { touched } = useTouched();
	if (blocked === undefined) return null;
	return (
		<Reason shown={pressStands(blocked, props.stood) || touched}>
			{blocked}
		</Reason>
	);
}

export function RowMore(props: {
	more: Offered<readonly MenuEntry[] | undefined>;
	extra?: readonly MenuEntry[];
	named: string;
	tabIndex?: -1;
}) {
	const words = useWords();
	const { painted, items } = useMoreMenu(props.more);
	if (painted) return <PaintedMore named={props.named} />;
	const all = props.extra?.length ? [...items, ...props.extra] : items;
	if (!all.length) return null;
	return (
		<MenuBase
			label={`${words.more} ${props.named}`}
			title={props.named}
			items={all}
			tabIndex={props.tabIndex}
		/>
	);
}
