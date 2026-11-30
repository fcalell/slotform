import { cn } from "@slotform/ui-core/cn";
import type { CountLink } from "@slotform/ui-core/descriptors";
import type { shownText } from "@slotform/ui-core/read";
import { LINK_TARGET } from "@slotform/ui-core/roster/button";
import { FIGURES, text } from "@slotform/ui-core/roster/shared";
import { COUNT_LINKS } from "@slotform/ui-core/roster/stats";
import { ButtonLink } from "../../atoms/button/link.tsx";
import { Painted } from "../../lib/paint.tsx";
import { NUMBER } from "./parts.ts";

const COUNTS = "flex flex-wrap";
const PAINTED = "flex items-center";

const LINE = cn(text({ role: "meta" }), COUNT_LINKS, COUNTS);

/** The `line` a cell says under its figure, in meta; `painted` while it is not here, a phrase's filler. Outside the package's exports. */
export function Said(props: {
	line: ReturnType<typeof shownText>;
	at: number;
}) {
	const { line, at } = props;
	if (!line) return null;
	return (
		<p className={text({ role: "meta" })}>
			{line.painted ? <Painted role="phrase" at={at} /> : line.text}
		</p>
	);
}

/** A line of counts that lead to their lists: each a figure and its label as a standalone link on the target height; `painted` while the counts are not here, one link's target box and a phrase's filler. Outside the package's exports. */
export function CountLinks({
	counts,
	painted,
}: {
	counts: readonly CountLink[];
	painted?: boolean;
}) {
	if (painted)
		return (
			<p className={LINE}>
				<span className={cn(LINK_TARGET, PAINTED)}>
					<Painted role="phrase" />
				</span>
			</p>
		);
	return (
		<p className={LINE}>
			{counts.map((count, at) => (
				<ButtonLink key={at} href={count.href}>
					<span>
						<span className={FIGURES}>{NUMBER.format(count.value)}</span>{" "}
						{count.label}
					</span>
				</ButtonLink>
			))}
		</p>
	);
}
