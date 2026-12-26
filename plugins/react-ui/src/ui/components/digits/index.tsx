/** A short code that the person compares with the one on another screen. */
export function Digits({ code }: { code: string }) {
	return (
		<p
			role="status"
			className="rounded-2xl bg-surface py-8 text-center font-mono text-ink text-title tracking-[0.2em]"
		>
			{code}
		</p>
	);
}
