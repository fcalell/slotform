import { cn } from "@slotform/ui-core/cn";
import type { StatusMark } from "@slotform/ui-core/descriptors";
import { useWords } from "@slotform/ui-core/react/words";
import { CENTRED_INLINE } from "@slotform/ui-core/roster/shared";
import { STATUS, STATUS_LABEL } from "@slotform/ui-core/roster/status";
import { StatusDot } from "../../atoms/status/dot.tsx";

const WORD = "min-w-0 break-words";

/** A status as a row's title (a value in a fact row): its tone's mark and its word, plain, as a status is wherever it is no fact of a facts line; the state pill's tint and outline are a control's (a pick of states), never a value's, so colour stays on the glyph. */
export function StatusValue({ status }: { status: StatusMark }) {
	const words = useWords();
	return (
		<span className={cn(STATUS, CENTRED_INLINE)}>
			<StatusDot tone={status.tone} />
			<span className={cn(STATUS_LABEL, WORD)}>
				{status.label ?? words[status.tone]}
			</span>
		</span>
	);
}
