import { Toast as Control } from "@base-ui/react/toast";
import { TOAST_GLYPHS } from "@slotform/ui-core/banner";
import { cn } from "@slotform/ui-core/cn";
import type { LinkAct } from "@slotform/ui-core/descriptors";
import { useOffer } from "@slotform/ui-core/react/acts";
import { useWords } from "@slotform/ui-core/react/words";
import { bannerGlyph } from "@slotform/ui-core/roster/banner";
import { text, YIELDS_FIRST } from "@slotform/ui-core/roster/shared";
import { LAYER_TOAST, TOAST } from "@slotform/ui-core/roster/toast";
import { use } from "react";
import type { Act } from "../../../lib/act.ts";
import type { Closed } from "../../../lib/closed.ts";
import { RunText } from "../../../lib/code.tsx";
import { type ToastData, ToastEntry } from "../../../lib/toast.ts";
import { IconButtonBase } from "../../atoms/button/glyph.tsx";
import { Icon } from "../../atoms/icon/index.tsx";
import { ActFace } from "../button/face.tsx";

const BOX = "flex items-center max-w-full pointer-events-auto touch-pan-y";
const HUG = "max-tablet:w-fit max-tablet:left-0 max-tablet:mx-auto";
const STACKED =
	"absolute bottom-0 right-0 -translate-y-[calc(var(--toast-offset-y)_+_var(--toast-index)_*_var(--spacing-gap))]";
const GLYPH = "flex shrink-0";
const SENTENCE = `min-w-0 grow ${YIELDS_FIRST}`;
const ACT = "flex min-w-0 max-w-full";

type ToastProps = Closed &
	Pick<ToastData, "sentence" | "tone" | "act" | "subject">;

/** A raised toast: the tone's glyph, the act it reports on and the sentence, its act and the dismiss act. */
export function Toast({ sentence, tone = "done", act, subject }: ToastProps) {
	const words = useWords();
	const entry = use(ToastEntry);
	const { drawn, given } = useOffer<Act | LinkAct>(act);
	if (!entry)
		throw new Error(
			"a Toast stands in the Shell's toasts layer, queued by toast()",
		);
	const alerted = tone === "failed";
	return (
		<Control.Root
			toast={entry}
			swipeDirection="right"
			role={alerted ? "alertdialog" : "dialog"}
			aria-live={alerted ? "off" : undefined}
			data-toast=""
			className={cn(TOAST, BOX, STACKED, HUG, LAYER_TOAST)}
		>
			<span className={cn(bannerGlyph({ tone }), GLYPH)}>
				<Icon name={TOAST_GLYPHS[tone]} />
			</span>
			<Control.Title
				render={<span />}
				className={cn(text({ role: "body" }), SENTENCE)}
			>
				{subject === undefined ? (
					sentence
				) : (
					<RunText runs={[{ strong: subject }, ` ${sentence}`]} whole />
				)}
			</Control.Title>
			{drawn ? (
				<span className={ACT}>
					<ActFace act={given} kind="secondary" />
				</span>
			) : null}
			<Control.Close
				aria-hidden={false}
				render={<IconButtonBase icon="X" label={words.dismiss} />}
			/>
		</Control.Root>
	);
}
