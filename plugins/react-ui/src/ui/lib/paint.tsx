import { cn } from "@slotform/ui-core/cn";
import {
	PAINT_ROWS,
	type PaintRole,
	paintText,
	scrambled,
} from "@slotform/ui-core/paint";
import { PULSE, paint } from "@slotform/ui-core/roster/shared";
import { Fragment, type ReactNode } from "react";
import { ScrambledGlyphs } from "./scramble.tsx";

if (typeof document !== "undefined") {
	document.addEventListener(
		"animationstart",
		(event) => {
			if (event.animationName !== "pulse-fill") return;
			const target = event.target;
			if (!(target instanceof Element)) return;
			for (const one of target.getAnimations()) {
				if (one instanceof CSSAnimation && one.animationName === "pulse-fill") {
					one.startTime = 0;
				}
			}
		},
		true,
	);
}

const GLYPHS = cn(
	paint({ kind: "glyphs" }),
	"box-decoration-clone select-none",
	PULSE,
);

/** The paint of a part's own box (a mark, a block): its fill, content not drawn. */
export const PAINT_BOX = cn(paint({ kind: "box" }), PULSE);

/** The paint of a control: its own box filled, its content invisible; the control is also `inert`. */
export const PAINT_CONTROL = cn(paint({ kind: "control" }), PULSE);

/** The paint of a control whose children stand in its box (a field's text, a pick's options, a slider's track): the control's paint, each child kept in place and not drawn. */
export const PAINT_CONTROL_HIDDEN = cn(PAINT_CONTROL, "*:invisible");

/** A text region's paint, set inside the region's own text element (no wrapper box): each line box a bar, or, where the theme scrambles the region's kind (`theme.loading`) and the region is one line, the scramble over the same box. */
export function Painted({ role, at = 0 }: { role: PaintRole; at?: number }) {
	if (scrambled(role)) return <ScrambledGlyphs role={role} at={at} />;
	return (
		<span
			aria-hidden
			data-painted=""
			data-flush={role === "figure" ? "" : undefined}
			className={GLYPHS}
		>
			{paintText(role, at)}
		</span>
	);
}

/** `PAINT_ROWS` sentences of paint in a text region, `between` set between them. */
export function PaintedLines({ between }: { between: ReactNode }) {
	return Array.from({ length: PAINT_ROWS }, (_, at) => (
		<Fragment key={at}>
			{at > 0 ? between : null}
			<Painted role="sentence" at={at} />
		</Fragment>
	));
}
