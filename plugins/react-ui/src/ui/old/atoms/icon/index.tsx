import { cn } from "@slotform/ui-core/cn";
import type { IconName } from "@slotform/ui-core/descriptors";
import { type IconFit, icon } from "@slotform/ui-core/roster/icon";
import { ICON_STROKE, type IconStroke } from "@slotform/ui-core/tokens";
import { Icon as Glyph } from "lucide-react";
import type { Closed } from "../../../lib/closed.ts";
import { useGlyph } from "../../../lib/glyph.ts";
import { PAINT_BOX } from "../../../lib/paint.tsx";

const GLYPH = "shrink-0";

interface IconProps extends Closed {
	name: IconName;
	fit?: IconFit;
}

/** What every icon draws: the public `Icon` at the line weight, or a mark that carries meaning (a change mark) at the mark weight. */
export function IconBase({
	name,
	fit,
	stroke,
	painted,
}: IconProps & { stroke: IconStroke; painted?: boolean }) {
	const data = useGlyph(name);
	if (painted || !data)
		return (
			<span
				aria-hidden
				data-fetching={painted ? undefined : ""}
				className={cn(icon({ fit: fit ?? "body" }), GLYPH, PAINT_BOX)}
			/>
		);
	return (
		<Glyph
			icon={data}
			className={cn(icon({ fit: fit ?? "body" }), GLYPH)}
			strokeWidth={ICON_STROKE[stroke]}
			aria-hidden
		/>
	);
}

/** A glyph in the ink of its place (currentColor), at the size of what it sits beside. */
export function Icon({ name, fit }: IconProps) {
	return <IconBase name={name} fit={fit} stroke="line" />;
}
