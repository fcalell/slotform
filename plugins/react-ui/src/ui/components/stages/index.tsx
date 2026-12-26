import { Icon } from "../icon/index.tsx";
import { Working } from "../progress/index.tsx";

/** One stage of something that goes from a start to an end. */
export interface Stage {
	title: string;
	fact?: string;
	line?: string;
	state: "done" | "now" | "later" | "ended";
}

const MARKS = {
	done: <Icon name="Check" tone="done" line="strong" />,
	now: <Working />,
	later: (
		<span className="size-3 rounded-full shadow-[inset_0_0_0_1.5px_var(--ink-3)]" />
	),
	ended: <Icon name="X" tone="failed" line="strong" />,
};

/** The stages of a thing, one under the other, and where it is now. */
export function Stages({ stages }: { stages: readonly Stage[] }) {
	return (
		<ol className="grid">
			{stages.map(({ title, fact, line, state }, index) => (
				<li
					key={index}
					aria-current={state === "now" ? "step" : undefined}
					className="flex gap-3 text-body"
				>
					<span className="flex flex-col items-center">
						<span className="relative top-px flex h-6 w-4.5 shrink-0 items-center justify-center text-ink-2">
							{MARKS[state]}
						</span>
						{index < stages.length - 1 && (
							<span
								className={`my-1 w-0.5 flex-1 rounded-full ${state === "done" ? "bg-ink-3" : "bg-pressed"}`}
							/>
						)}
					</span>
					<span className="flex min-w-0 flex-1 justify-between gap-4 pb-5">
						<span className="min-w-0">
							<span
								className={`block ${state === "later" ? "text-ink-2" : "text-ink"} ${state === "now" ? "font-semibold" : ""}`}
							>
								{title}
							</span>
							{line && (
								<span className="block text-pretty text-ink-2 text-small">
									{line}
								</span>
							)}
						</span>
						{fact && (
							<span className="relative top-0.5 shrink-0 text-ink-2 text-small">
								{fact}
							</span>
						)}
					</span>
				</li>
			))}
		</ol>
	);
}
