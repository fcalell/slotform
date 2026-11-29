import { cn } from "@slotform/ui-core/cn";
import type { StatusMark } from "@slotform/ui-core/descriptors";
import { useWords } from "@slotform/ui-core/react/words";
import { STATUS, STATUS_LABEL } from "@slotform/ui-core/roster/status";
import { lineBox } from "@slotform/ui-core/roster/text";
import { StatusDot } from "../../atoms/status/dot.tsx";
import { Painted } from "../../lib/paint.tsx";

const LANE = "flex shrink-0 items-center h-[1lh]";
const WORD = "min-w-0 break-words";

/** The status dot (the spinner while `running`) of a room row whose only fact is its status: it stands at the start of the end group, before its word (`RowStatusWord`), which is no badge; a row's status among its facts is a badge (`StatusBadge`). */
export function RowStatusDot(props: { status: StatusMark; painted?: boolean }) {
	const { status, painted } = props;
	return (
		<span className={cn(lineBox({ role: "meta" }), LANE)}>
			{painted ? (
				<StatusDot tone="done" painted />
			) : (
				<StatusDot tone={status.tone} />
			)}
		</span>
	);
}

/** The status word of a room row whose only fact is its status, in the end group after its dot (`RowStatusDot`), a given word too, or a word's filler while the status is not here. Outside the package's exports. */
export function RowStatusWord(props: {
	status: StatusMark;
	painted?: boolean;
}) {
	const { status, painted } = props;
	const words = useWords();
	return (
		<span className={cn(STATUS_LABEL, WORD)}>
			{painted ? <Painted role="word" /> : (status.label ?? words[status.tone])}
		</span>
	);
}

const VALUE = "inline-flex items-center min-w-0 max-w-full";

/** A status as a row's title (a value in a fact row): its tone's mark and its word, plain, as a status is wherever it is no fact of a facts line; the state pill's tint and outline are a control's (a pick of states), never a value's, so colour stays on the glyph. */
export function StatusValue({ status }: { status: StatusMark }) {
	const words = useWords();
	return (
		<span className={cn(STATUS, VALUE)}>
			<StatusDot tone={status.tone} />
			<span className={cn(STATUS_LABEL, WORD)}>
				{status.label ?? words[status.tone]}
			</span>
		</span>
	);
}
