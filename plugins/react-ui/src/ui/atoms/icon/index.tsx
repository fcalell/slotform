import { cn } from "@slotform/ui-core/cn";
import type { IconName } from "@slotform/ui-core/descriptors";
import { type IconFit, icon } from "@slotform/ui-core/roster/icon";
import { ICON_STROKE, type IconStroke } from "@slotform/ui-core/tokens";
import * as lucide from "lucide-react";
import type { Closed } from "../../lib/closed.ts";
import { PAINT_BOX } from "../../lib/paint.tsx";

const GLYPH = "shrink-0";

const GLYPHS: Record<IconName, lucide.LucideIcon> = lucide;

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
	const Glyph = GLYPHS[name];
	if (painted)
		return (
			<span
				aria-hidden
				className={cn(icon({ fit: fit ?? "body" }), GLYPH, PAINT_BOX)}
			/>
		);
	return (
		<Glyph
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
