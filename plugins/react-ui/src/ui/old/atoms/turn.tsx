import { cn } from "@slotform/ui-core/cn";
import type { IconName } from "@slotform/ui-core/descriptors";
import type { IconFit } from "@slotform/ui-core/roster/icon";
import { CHEVRON } from "@slotform/ui-core/roster/shared";
import { Icon } from "./icon/index.tsx";

const BY = { quarter: "-rotate-90", half: "rotate-180" } as const;

/** A glyph that turns instead of being swapped for its opposite: a disclosure chevron, a sort arrow. It stands as `name` and, `turned`, a quarter or a half turn from it, on `CHEVRON`'s rung. */
export function Turn(props: {
	name: IconName;
	fit?: IconFit;
	turned: boolean;
	by: keyof typeof BY;
}) {
	return (
		<span
			className={cn(
				"inline-flex shrink-0",
				CHEVRON,
				props.turned && BY[props.by],
			)}
		>
			<Icon name={props.name} fit={props.fit} />
		</span>
	);
}
