import { Button as BaseButton } from "@base-ui/react/button";
import { cn } from "@slotform/ui-core/cn";
import { paintText } from "@slotform/ui-core/paint";
import { useWords } from "@slotform/ui-core/react/words";
import {
	CHIP_LABEL,
	chip,
	chipDot,
	REMOVE_HIT,
} from "@slotform/ui-core/roster/chip";
import { BLOCK_IN } from "@slotform/ui-core/roster/shared";
import type { ChipFamily } from "@slotform/ui-core/tokens";
import { PAINT_BOX } from "../../lib/paint.tsx";
import { Icon } from "../icon/index.tsx";

const BOX = "inline-flex items-center min-w-0 whitespace-nowrap";
const LABEL = "truncate";
const REMOVE =
	"group inline-flex items-center justify-center shrink-0 min-h-target min-w-target -m-[calc((var(--spacing-target)-1lh)/2)] text-caption leading-caption focus-visible:outline-none";
const DISC =
	"h-lh w-lh group-hover:bg-wash-hover group-active:bg-wash-press in-data-[modality=keyboard]:group-focus-visible:outline-2 group-focus-visible:-outline-offset-2 group-focus-visible:outline-ring";

/** The pill every Chip renders: outlined on the surface, a dot in the family's hue, then the label in the body ink; the neutral family, which has no hue, draws the label alone on its soft ground with no edge, so a dotless box never reads as a control. */
export function ChipBase({
	label,
	family,
	onRemove,
	painted,
	quiet,
}: {
	/** The value (a word; truncates past the short measure). */
	label: string;
	/** The family of values it belongs to: the dot's hue; `neutral` draws no dot. */
	family: ChipFamily;
	/** Adds the remove act, a round disc closing the right end of the pill. */
	onRemove?: () => void;
	/** The pill while its value is not here: its box filled at a word's length, inert. */
	painted?: boolean;
	/** The label in the meta ink, the quietest a word has: a chip on a dimmed edge. */
	quiet?: boolean;
}) {
	const words = useWords();
	const hued = family !== "neutral";
	const ground = hued ? "edge" : "soft";
	if (painted)
		return (
			<span
				inert
				aria-hidden
				className={cn(chip({ trailing: "none", ground }), BOX, PAINT_BOX)}
			>
				{hued ? (
					<span className={cn(chipDot({ family }), "invisible")} />
				) : null}
				<span className={cn(CHIP_LABEL, LABEL, "invisible")}>
					{paintText("word")}
				</span>
			</span>
		);
	return (
		<span
			className={cn(
				chip({ trailing: onRemove ? "remove" : "none", ground }),
				BOX,
				onRemove && BLOCK_IN,
			)}
		>
			{hued ? <span className={chipDot({ family })} /> : null}
			<span className={cn(CHIP_LABEL, LABEL, quiet && "text-ink-meta")}>
				{label}
			</span>
			{onRemove ? (
				<BaseButton
					aria-label={`${words.remove} ${label}`}
					onClick={onRemove}
					className={REMOVE}
				>
					<span className={cn(REMOVE_HIT, DISC)}>
						<Icon name="X" fit="meta" />
					</span>
				</BaseButton>
			) : null}
		</span>
	);
}
