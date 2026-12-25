import { cn } from "@slotform/ui-core/cn";
import { markedRuns } from "@slotform/ui-core/form";
import type { Recovery } from "@slotform/ui-core/react/acts";
import { useReasonShown } from "@slotform/ui-core/react/reason";
import { link } from "@slotform/ui-core/roster/button";
import { FIELD_ERROR_LINE } from "@slotform/ui-core/roster/form-field";
import { FLOW_IN, text } from "@slotform/ui-core/roster/shared";
import { partRuns } from "@slotform/ui-core/runs";
import { RunText } from "../../../lib/code.tsx";
import { TEXT_PRESS } from "./link.tsx";

const END = "text-end";
const END_BANNER = "text-end @max-list/banner:text-start";
const KEPT = "invisible";

/** A blocked act's reason or a failed act's outcome, drawn once `shown`: a line, so it fades in on `fast` and pushes what follows at once, and leaves at once. A `recover` ends it with what the outcome allows: Retry where nothing applied, Check where that is not known. */
export function Reason(props: {
	shown: boolean;
	kept?: boolean;
	failed?: boolean;
	end?: boolean | "banner";
	recover?: Recovery;
	children: string;
}) {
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
			role={
				props.shown
					? props.failed
						? "alert"
						: props.recover && "status"
					: undefined
			}
			className={cn(
				props.failed ? FIELD_ERROR_LINE : text({ role: "meta" }),
				end,
				!props.shown && KEPT,
			)}
		>
			{props.shown ? (
				<span key={sentence} className={FLOW_IN}>
					{drawn}
					{props.recover ? (
						<>
							{" "}
							<button
								type="button"
								onClick={props.recover.run}
								className={cn(link({ fit: "inline" }), TEXT_PRESS.inline)}
							>
								{props.recover.label}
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
