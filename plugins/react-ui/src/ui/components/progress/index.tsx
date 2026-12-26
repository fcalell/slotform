const R = 7;
const ROUND = 2 * Math.PI * R;

function Ring({ value, turns }: { value: number; turns?: boolean }) {
	return (
		<svg
			viewBox="0 0 18 18"
			className={`size-4.5 ${turns ? "animate-[spin_1s_linear_infinite]" : "-rotate-90"}`}
			aria-hidden
		>
			<circle
				cx="9"
				cy="9"
				r={R}
				fill="none"
				strokeWidth="2.5"
				className="stroke-pressed"
			/>
			<circle
				cx="9"
				cy="9"
				r={R}
				fill="none"
				strokeWidth="2.5"
				strokeLinecap="round"
				strokeDasharray={`${ROUND * value} ${ROUND}`}
				className="stroke-live"
			/>
		</svg>
	);
}

/** How far running work is, drawn where an icon stands. */
export function Progress({
	value,
}: {
	/** From 0 to 1. */
	value: number;
}) {
	return <Ring value={value} />;
}

/** Running work whose end is not known, drawn where an icon stands. */
export function Working() {
	return <Ring value={0.3} turns />;
}
