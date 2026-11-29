import { cn } from "@slotform/ui-core/cn";
import type { CountLink } from "@slotform/ui-core/descriptors";
import { formatterFor } from "@slotform/ui-core/format";
import { LINK_TARGET } from "@slotform/ui-core/roster/button";
import { FIGURES, text } from "@slotform/ui-core/roster/shared";
import { COUNT_LINKS } from "@slotform/ui-core/roster/stats";
import { ButtonLink } from "../../atoms/button/link.tsx";
import { Painted } from "../../lib/paint.tsx";

const COUNTS = "flex flex-wrap";
const PAINTED = "flex items-center";

const number = formatterFor("number");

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
			<p className={cn(text({ role: "meta" }), COUNT_LINKS, COUNTS)}>
				<span className={cn(LINK_TARGET, PAINTED)}>
					<Painted role="phrase" />
				</span>
			</p>
		);
	return (
		<p className={cn(text({ role: "meta" }), COUNT_LINKS, COUNTS)}>
			{counts.map((count, at) => (
				<ButtonLink key={at} href={count.href}>
					<span>
						<span className={FIGURES}>{number.format(count.value)}</span>{" "}
						{count.label}
					</span>
				</ButtonLink>
			))}
		</p>
	);
}
