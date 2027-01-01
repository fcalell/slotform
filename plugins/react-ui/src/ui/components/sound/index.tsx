import { use } from "react";
import { UiLocale, uiLabels } from "../../lib/locale.ts";
/** What happens in a talk: the person is awaited or heard, or the other side thinks, speaks, or works on something while it listens. */
export type TalkState =
	| "starting"
	| "listening"
	| "hearing"
	| "thinking"
	| "speaking"
	| "working"
	| "muted";

/** English talk state labels for callers not using a UI locale. */
export const TALK_WORDS: Record<TalkState, string> = uiLabels.en.talkState;

const BARS = [0.45, 0.9, 0.6, 1, 0.5];

const COLORS: Partial<Record<TalkState, string>> = {
	speaking: "bg-ink",
	muted: "bg-ink-3",
};

/** Five bars that move while somebody speaks, and rest as dots while nobody does. */
export function Sound({ state }: { state: TalkState }) {
	const { labels } = use(UiLocale);
	const moves = state === "hearing" || state === "speaking";
	return (
		<span
			role="status"
			aria-label={labels.talkState[state]}
			className="flex h-11 shrink-0 items-center justify-center gap-0.75 px-2"
		>
			{BARS.map((height, index) => (
				<span
					key={index}
					className={`w-0.75 rounded-full ${moves ? "hears" : ""} ${COLORS[state] ?? "bg-live"}`}
					style={{
						height: moves ? `${height * 1.125}rem` : "0.1875rem",
						animationDelay: `${index * -170}ms`,
					}}
				/>
			))}
		</span>
	);
}
