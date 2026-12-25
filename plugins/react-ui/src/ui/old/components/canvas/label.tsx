import { HANDOFF_GLYPH } from "@slotform/ui-core/canvas";
import { cn } from "@slotform/ui-core/cn";
import { PATH_TONE } from "@slotform/ui-core/roster/canvas";
import { ChipBase } from "../../atoms/chip/base.tsx";
import { Icon } from "../../atoms/icon/index.tsx";
import { UNZOOM } from "./floor.ts";
import type { Box } from "./geometry.ts";
import { keyboardFocus } from "./hit.ts";
import { type EdgeTone, FOCUSED } from "./look.ts";

const CHIP = "flex items-center gap-gap";
const INK = "text-ink-meta";
const DIM = "text-ink-mark";
const PLACED = "absolute pointer-events-none";
const HIDDEN = "invisible";
const CONTROL =
	"pointer-events-auto rounded-full hover:bg-wash-hover active:bg-wash-press";
const CHOSEN =
	"ring-2 ring-ink-body forced-colors:outline-2 forced-colors:outline-[Highlight]";
const RAISED = "z-1";
const RESTING =
	"opacity-0 pointer-events-none focus:opacity-100 focus:pointer-events-auto focus:z-1";

export interface EdgeChoice {
	name: string;
	chosen: boolean;
	onSelect: () => void;
	onFocusVisible: () => void;
}

export function EdgeLabel({
	label,
	handoff,
	tone = "rest",
	at,
	below = false,
	choice,
	handle = false,
}: {
	label?: string;
	handoff: boolean;
	tone?: EdgeTone;
	at?: Box;
	below?: boolean;
	choice?: EdgeChoice;
	handle?: boolean;
}) {
	const marks = (
		<>
			{handoff ? <Icon name={HANDOFF_GLYPH} fit="meta" /> : null}
			{label ? (
				<ChipBase label={label} family="neutral" quiet={tone === "dimmed"} />
			) : null}
			{handle && !handoff && !label ? <Icon name="Dot" fit="meta" /> : null}
		</>
	);
	const classes = cn(
		CHIP,
		PATH_TONE,
		tone === "dimmed" ? DIM : INK,
		at && PLACED,
	);
	const style = at && { left: at.x, top: at.y };
	if (choice && at)
		return (
			<button
				type="button"
				aria-label={choice.name}
				aria-current={choice.chosen || undefined}
				onClick={choice.onSelect}
				onFocus={keyboardFocus("", choice.onFocusVisible)}
				className={cn(
					classes,
					CONTROL,
					FOCUSED,
					choice.chosen && CHOSEN,
					below && (choice.chosen ? RAISED : RESTING),
				)}
				style={below ? { ...style, ...UNZOOM } : style}
			>
				{marks}
			</button>
		);
	return (
		<div className={cn(classes, below && HIDDEN)} style={style}>
			{marks}
		</div>
	);
}
