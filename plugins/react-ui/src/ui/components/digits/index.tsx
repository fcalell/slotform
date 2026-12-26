/** A short code that the person compares with the one on another screen, or types there after the address in `line`. An `old` one no longer works. */
export function Digits({
	code,
	line,
	old = false,
}: {
	code: string;
	line?: string;
	old?: boolean;
}) {
	return (
		<div
			className={`rounded-2xl bg-surface px-4 py-8 text-center font-mono text-ink ${old ? "opacity-35" : ""}`}
		>
			{line && (
				<p className="mb-2 py-2 text-body text-ink-2 [overflow-wrap:anywhere]">
					{line}
				</p>
			)}
			<p
				role="status"
				className={`text-title ${line ? "tracking-widest" : "tracking-[0.2em]"}`}
			>
				{code}
			</p>
		</div>
	);
}
