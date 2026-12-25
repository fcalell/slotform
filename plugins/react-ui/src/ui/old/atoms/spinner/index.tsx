import { cn } from "@slotform/ui-core/cn";
import {
	BUSY_GLYPHS,
	SPINNER,
	SPINNER_ARC,
	SPINNER_TRACK,
} from "@slotform/ui-core/roster/spinner";
import { BusyGlyphs, busyScrambles } from "../../../lib/scramble.tsx";

const BOX = "relative shrink-0 animate-spinner-in";
const TRACK = "absolute inset-0 border-current";
const ARC_INK = "border-current";
const ARC = "absolute inset-0 animate-spin";
const GLYPHS =
	"inline-flex shrink-0 items-center justify-center overflow-hidden animate-spinner-in";

/** A turning ring in the ink of its place (currentColor), the size of the glyph it replaces; hidden from assistive tech, since its owner announces the wait. */
export function Spinner() {
	if (busyScrambles())
		return (
			<span
				aria-hidden
				data-spinner
				style={{ width: "3ch" }}
				className={cn(BUSY_GLYPHS, GLYPHS)}
			>
				<BusyGlyphs />
			</span>
		);
	return (
		<span aria-hidden className={cn(SPINNER, BOX)}>
			<span className={cn(SPINNER_TRACK, TRACK)} />
			<span className={cn(ARC_INK, SPINNER_ARC, ARC)} />
		</span>
	);
}
