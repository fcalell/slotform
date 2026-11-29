import { Toast as Control } from "@base-ui/react/toast";
import { TOAST_GLYPHS } from "@slotform/ui-core/banner";
import { cn } from "@slotform/ui-core/cn";
import type { LinkAct } from "@slotform/ui-core/descriptors";
import { useWords } from "@slotform/ui-core/react/words";
import { text, YIELDS_FIRST } from "@slotform/ui-core/roster/shared";
import { LAYER_TOAST, TOAST, toastState } from "@slotform/ui-core/roster/toast";
import type { Tone } from "@slotform/ui-core/tokens";
import { use, useRef } from "react";
import { IconButtonBase } from "../../atoms/button/glyph.tsx";
import { Icon } from "../../atoms/icon/index.tsx";
import type { Act } from "../../lib/act.ts";
import type { Closed } from "../../lib/closed.ts";
import { useFollow } from "../../lib/follow.ts";
import { ToastEntry } from "../../lib/toast.ts";
import { ActFace } from "../button/face.tsx";

const BOX = "flex items-center max-w-full pointer-events-auto touch-pan-y";
const HUG = "touch:w-fit touch:left-0 touch:mx-auto";
const STACKED =
	"absolute bottom-0 right-0 -translate-y-[calc(var(--toast-offset-y)_+_var(--toast-index)_*_var(--spacing-gap))]";
const GLYPH = "flex shrink-0";
const SENTENCE = `min-w-0 grow ${YIELDS_FIRST}`;
const ACT = "flex min-w-0 max-w-full";

interface ToastProps extends Closed {
	sentence: string;
	tone?: Tone;
	act?: Act | LinkAct;
}

/** A raised toast: the tone's glyph, the sentence, its act and the dismiss act. */
export function Toast({ sentence, tone = "done", act }: ToastProps) {
	const words = useWords();
	const entry = use(ToastEntry);
	const { close } = Control.useToastManager();
	const root = useRef<HTMLDivElement>(null);
	const swipe = useFollow({
		target: root,
		axis: "x",
		away: "inline-end",
		enabled: true,
		onAway: () => entry && close(entry.id),
	});
	if (!entry)
		throw new Error(
			"a Toast stands in the Shell's toasts layer, queued by toast()",
		);
	const alerted = entry.priority === "high";
	return (
		<Control.Root
			ref={root}
			toast={entry}
			swipeDirection={[]}
			onPointerDown={swipe.onPointerDown}
			onPointerMove={swipe.onPointerMove}
			onPointerUp={swipe.onPointerUp}
			onPointerCancel={swipe.onPointerCancel}
			aria-hidden={alerted ? false : undefined}
			aria-live={alerted ? "off" : undefined}
			data-toast=""
			className={cn(TOAST, BOX, STACKED, HUG, LAYER_TOAST)}
		>
			<span className={cn(toastState({ tone }), GLYPH)}>
				<Icon name={TOAST_GLYPHS[tone]} />
			</span>
			<Control.Title
				render={<span />}
				className={cn(text({ role: "body" }), SENTENCE)}
			>
				{sentence}
			</Control.Title>
			{act ? (
				<span className={ACT}>
					<ActFace
						act={act}
						kind="secondary"
						blocked={"blocked" in act ? act.blocked : undefined}
					/>
				</span>
			) : null}
			<Control.Close
				aria-hidden={false}
				render={<IconButtonBase icon="X" label={words.dismiss} />}
			/>
		</Control.Root>
	);
}
