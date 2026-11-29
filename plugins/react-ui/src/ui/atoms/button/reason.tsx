import { cn } from "@slotform/ui-core/cn";
import { markedRuns } from "@slotform/ui-core/form";
import { useReasonShown } from "@slotform/ui-core/react/reason";
import { FIELD_ERROR_LINE } from "@slotform/ui-core/roster/form-field";
import { FLOW_IN, text } from "@slotform/ui-core/roster/shared";
import { partRuns } from "@slotform/ui-core/runs";
import { RunText } from "../../lib/code.tsx";

const END = "text-end";
const END_DESKTOP = "text-end touch:text-start";
const KEPT = "invisible";

/** A blocked act's reason, drawn once `shown`: a line, so it fades in on `fast` and pushes what follows at once, and leaves at once. */
export function Reason(props: {
	shown: boolean;
	kept?: boolean;
	failed?: boolean;
	end?: boolean | "desktop";
	children: string;
}) {
	if (!(props.shown || props.kept)) return null;
	const end = props.end === "desktop" ? END_DESKTOP : props.end && END;
	const words = props.children;
	const said = props.failed ? partRuns(markedRuns(words)) : [words];
	const drawn =
		said.length === 1 && typeof said[0] === "string" ? (
			words
		) : (
			<RunText runs={said} whole />
		);
	return (
		<p
			role={props.failed && props.shown ? "alert" : undefined}
			className={cn(
				props.failed ? FIELD_ERROR_LINE : text({ role: "meta" }),
				end,
				!props.shown && KEPT,
			)}
		>
			{props.shown ? (
				<span key={words} className={FLOW_IN}>
					{drawn}
				</span>
			) : (
				drawn
			)}
		</p>
	);
}

export function useReasonLine(
	blocked: string | undefined,
	end?: boolean | "desktop",
) {
	const { host, reason } = useReasonShown(blocked);
	const line =
		reason === undefined ? null : (
			<Reason shown end={end}>
				{reason}
			</Reason>
		);
	return { host, line };
}
