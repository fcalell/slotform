import { cn } from "@slotform/ui-core/cn";
import { type ReactNode, useMemo, useState } from "react";
import { type PaneKind, PanesContainer } from "../../../lib/container.ts";

const PLACE = "@container/place flex grow min-h-0 min-w-0";
const SHARE =
	"[&>[data-page]:not(:last-of-type)]:w-[calc(var(--container-reading)+2*var(--spacing-page))] place-tablet:[&>[data-page]:not(:last-of-type)]:min-w-region-min [&>[data-page]:not(:last-of-type)]:shrink [&>[data-page]:not(:last-of-type)]:grow-0 [&>[data-page]:not(:last-of-type)]:basis-auto [&>[data-page]:not(:last-of-type)]:border-e [&>[data-page]:not(:last-of-type)]:border-edge place-tablet:[&>[data-page]:last-of-type:not(:first-of-type)]:basis-[calc(var(--container-reading)+2*var(--spacing-page))] place-tablet:[&>[data-page]:last-of-type:not(:first-of-type)]:min-w-[min(var(--container-list),calc(100%-var(--container-region-min)))]";
const CANVAS =
	"[&>[data-page][data-fill]:not(:last-of-type):has([data-wide])]:grow [&>[data-page][data-fill]:not(:last-of-type):has([data-wide])]:basis-0 place-tablet:[&>[data-fill]:has([data-wide])+[data-page]:last-of-type:not([data-expanded])]:grow-0 place-tablet:[&>[data-fill]:has([data-wide])+[data-page]:last-of-type:not([data-expanded])]:basis-auto place-tablet:[&>[data-fill]:has([data-wide])+[data-page]:last-of-type:not([data-expanded])]:w-list";
const FOLD =
	"place-max-tablet:[&>[data-page]:not(:last-of-type):not(:has(~[data-standing]))]:hidden [&>[data-page]:has(~[data-expanded])]:hidden";
const ACTS =
	"[&>[data-page]]:[--pane-back:none] [&>[data-page]]:[--pane-expand:none] [&>[data-page]:not(:first-of-type)]:[--pane-expand:flex] place-max-tablet:[&>[data-page]]:[--pane-back:flex] place-max-tablet:[&>[data-page]:not(:first-of-type)]:[--pane-expand:none]";
const STANDING =
	"place-max-tablet:[&>[data-page]:not(:last-of-type):has(~[data-standing])]:w-full place-max-tablet:[&>[data-page]:not(:last-of-type):has(~[data-standing])]:grow place-max-tablet:[&>[data-page]:not(:last-of-type):has(~[data-standing])]:border-e-0 place-max-tablet:[&>[data-standing]:not(:first-of-type)]:hidden";
const TRAIL =
	"place-tablet:[&>[data-page]:not(:first-of-type):not([data-expanded])]:[--pane-trail:none]";

const NAME = "sr-only";

export function Panes(props: {
	/** The page's `h1`, the name of where you are, drawn apart from sight; the place's Pane takes it as its title and a record's Pane draws it before the record's name. */
	title?: string;
	/** The route's Panes, in order. */
	children?: ReactNode;
}) {
	const [stand] = useState(standing);
	const frame = useMemo(
		() => ({ name: props.title, stand }),
		[props.title, stand],
	);
	return (
		<PanesContainer value={frame}>
			<div className={cn(PLACE, SHARE, CANVAS, FOLD, STANDING, ACTS, TRAIL)}>
				{props.title ? <h1 className={NAME}>{props.title}</h1> : null}
				{props.children}
			</div>
		</PanesContainer>
	);
}

const SECOND: Record<PaneKind, string> = {
	record:
		"Panes: a second record's Pane; a record linked from a record opens in its own place",
	place: "Panes: a second place's Pane; a place's tabs stand in its one Pane",
};

function standing(): (kind: PaneKind) => () => void {
	const count: Record<PaneKind, number> = { place: 0, record: 0 };
	return (kind) => {
		if (count[kind] === 1) throw new Error(SECOND[kind]);
		count[kind] += 1;
		return () => {
			count[kind] -= 1;
		};
	};
}
