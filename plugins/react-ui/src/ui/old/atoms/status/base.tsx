import { cn } from "@slotform/ui-core/cn";
import { useWords } from "@slotform/ui-core/react/words";
import { CENTRED_INLINE } from "@slotform/ui-core/roster/shared";
import {
	STATE_CHIP_LABEL,
	STATUS,
	STATUS_LABEL,
	stateChip,
} from "@slotform/ui-core/roster/status";
import type { Tone } from "@slotform/ui-core/tokens";
import { Painted } from "../../../lib/paint.tsx";
import { StatusDot } from "./dot.tsx";

const WORD = "truncate";
/** What every status draws: the public `Status`, or `painted` (the dot's box and a word's filler while the status's data is not here, inert). */
export function StatusBase(
	props:
		| {
				tone: Tone;
				label?: string;
				painted?: never;
		  }
		| { painted: true },
) {
	const words = useWords();
	if (props.painted)
		return (
			<span inert className={cn(STATUS, CENTRED_INLINE)}>
				<StatusDot tone="done" painted />
				<span className={cn(STATUS_LABEL, WORD)}>
					<Painted role="word" />
				</span>
			</span>
		);
	const label = props.label ?? words[props.tone];
	if (props.label !== undefined)
		return (
			<span
				className={cn(stateChip({ tone: props.tone }), STATUS, CENTRED_INLINE)}
			>
				<StatusDot tone={props.tone} />
				<span className={cn(STATE_CHIP_LABEL, WORD)}>{label}</span>
			</span>
		);
	return (
		<span className={cn(STATUS, CENTRED_INLINE)}>
			<StatusDot tone={props.tone} />
			<span className={cn(STATUS_LABEL, WORD)}>{label}</span>
		</span>
	);
}
