import type { DiffLine, Hunk } from "@slotform/ui-core/descriptors";
import { hunkContext, hunkKey, lineKey } from "@slotform/ui-core/line-diff";
import { memo, use } from "react";
import { UiLocale } from "../../lib/locale.ts";

const KINDS: Record<DiffLine["kind"], { sign: string; look: string }> = {
	context: { sign: " ", look: "text-ink-2" },
	added: { sign: "+", look: "bg-added text-ink" },
	removed: { sign: "−", look: "bg-removed text-ink" },
};

const numberOf = ({ kind, before, after }: DiffLine) =>
	kind === "removed" ? before : after;

const TAB = 2;

function Code({ text }: { text: string }) {
	const code = text.trimStart();
	const before = text.slice(0, text.length - code.length);
	const tabs = before.split("\t").length - 1;
	const indent = before.length + tabs * (TAB - 1) + 2;
	return (
		<code
			className="min-w-0 flex-1 whitespace-pre-wrap break-words font-mono"
			style={{ paddingLeft: `${indent}ch`, textIndent: `-${indent}ch` }}
		>
			{before && (
				<span className="inline-block indent-0" style={{ tabSize: TAB }}>
					{before}
				</span>
			)}
			{code}
		</code>
	);
}

/** What changed in a text, one part under the other. */
export const Diff = memo(function Diff({
	hunks,
	prose,
}: {
	/** The parts that changed, with the lines around them. */
	hunks: readonly Hunk[];
	/** The lines are paragraphs, not code. */
	prose?: boolean;
}) {
	const { labels } = use(UiLocale);
	return (
		<div className="reading-block grid grid-cols-1 gap-6">
			{hunks.map((hunk, index) => {
				const place = hunkContext(hunk);
				const first = hunk.lines[0];
				const line = first && numberOf(first);
				const heading =
					place && line !== undefined ? labels.lineAt(place, line) : place;
				return (
					<section key={hunkKey(hunk, index)}>
						{heading && (
							<h2 className="wrap-anywhere mb-1.5 text-ink-3 text-small">
								{heading}
							</h2>
						)}
						<div
							className={`-mx-(--frame-inset) overflow-hidden rounded-xl ${prose ? "text-body" : "font-mono text-small [word-spacing:0]"}`}
						>
							{hunk.lines.map((line) => {
								const { sign, look } = KINDS[line.kind];
								return (
									<div
										key={lineKey(line)}
										className={`flex px-(--frame-inset) ${prose ? "py-1.5" : "py-px"} ${look}`}
									>
										{!prose && (
											<span className="w-7.5 shrink-0 select-none text-ink-2 text-xs/5 tabular-nums">
												{numberOf(line)}
											</span>
										)}
										<span className="w-4 shrink-0 select-none">{sign}</span>
										{prose ? (
											<span className="min-w-0 flex-1 text-pretty">
												{line.text}
											</span>
										) : (
											<Code text={line.text} />
										)}
									</div>
								);
							})}
						</div>
					</section>
				);
			})}
		</div>
	);
});
