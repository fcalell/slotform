import { cn } from "@slotform/ui-core/cn";
import { markedRuns } from "@slotform/ui-core/form";
import { useReasonShown } from "@slotform/ui-core/react/reason";
import { useWords } from "@slotform/ui-core/react/words";
import { link } from "@slotform/ui-core/roster/button";
import { FIELD_ERROR_LINE } from "@slotform/ui-core/roster/form-field";
import { FLOW_IN, text } from "@slotform/ui-core/roster/shared";
import { partRuns } from "@slotform/ui-core/runs";
import { RunText } from "../../lib/code.tsx";
import { TEXT_PRESS } from "./link.tsx";

const END = "text-end";
const END_BANNER = "text-end @max-list/banner:text-start";
const KEPT = "invisible";

/** A blocked act's reason or a failed act's outcome, drawn once `shown`: a line, so it fades in on `fast` and pushes what follows at once, and leaves at once. A `retry` ends it with Retry, the one way to send the act again. */
export function Reason(props: {
	shown: boolean;
	kept?: boolean;
	failed?: boolean;
	end?: boolean | "banner";
	retry?: () => void;
	children: string;
}) {
	const words = useWords();
	if (!(props.shown || props.kept)) return null;
	const end = props.end === "banner" ? END_BANNER : props.end && END;
	const sentence = props.children;
	const said = props.failed ? partRuns(markedRuns(sentence)) : [sentence];
	const drawn =
		said.length === 1 && typeof said[0] === "string" ? (
			sentence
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
				<span key={sentence} className={FLOW_IN}>
					{drawn}
					{props.retry ? (
						<>
							{" "}
							<button
								type="button"
								onClick={props.retry}
								className={cn(link({ fit: "inline" }), TEXT_PRESS.inline)}
							>
								{words.retry}
							</button>
						</>
					) : null}
				</span>
			) : (
				drawn
			)}
		</p>
	);
}

export function useReasonLine(
	blocked: string | undefined,
	end?: boolean | "banner",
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
