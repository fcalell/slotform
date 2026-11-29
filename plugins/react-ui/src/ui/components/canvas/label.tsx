import { HANDOFF_GLYPH } from "@slotform/ui-core/canvas";
import { cn } from "@slotform/ui-core/cn";
import { PATH_TONE } from "@slotform/ui-core/roster/canvas";
import { ChipBase } from "../../atoms/chip/base.tsx";
import { Icon } from "../../atoms/icon/index.tsx";
import type { Box } from "./geometry.ts";
import type { EdgeTone } from "./look.ts";

const CHIP = "flex items-center gap-gap";
const INK = "text-ink-meta";
const DIM = "text-ink-mark";
const PLACED = "absolute pointer-events-none";
const HIDDEN = "invisible";

export function EdgeLabel({
	label,
	handoff,
	tone = "rest",
	at,
	below = false,
}: {
	label?: string;
	handoff: boolean;
	tone?: EdgeTone;
	at?: Box;
	below?: boolean;
}) {
	return (
		<div
			className={cn(
				CHIP,
				PATH_TONE,
				tone === "dimmed" ? DIM : INK,
				at && PLACED,
				below && HIDDEN,
			)}
			style={at && { left: at.x, top: at.y }}
		>
			{handoff ? <Icon name={HANDOFF_GLYPH} fit="meta" /> : null}
			{label ? (
				<ChipBase label={label} family="neutral" quiet={tone === "dimmed"} />
			) : null}
		</div>
	);
}
