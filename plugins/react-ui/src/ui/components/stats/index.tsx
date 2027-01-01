/** One figure with its name. */
export interface Stat {
	name: string;
	value: string;
	note?: string;
}

/** A few figures side by side. */
export function Stats({ stats }: { stats: readonly Stat[] }) {
	return (
		<dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,6.5rem),1fr))] gap-4 wrap-anywhere">
			{stats.map(({ name, value, note }) => (
				<div key={name} className="min-w-0">
					<dt className="text-pretty text-ink-3 text-small">{name}</dt>
					<dd className="font-semibold text-ink text-lead tabular-nums">
						{value}
					</dd>
					{note && <dd className="text-ink-2 text-small">{note}</dd>}
				</div>
			))}
		</dl>
	);
}

/** How much of a limit is used. */
export function Meter({
	label,
	value,
	full,
}: {
	label: string;
	/** From 0 to 1. */
	value: number;
	/** The limit is reached. */
	full?: boolean;
}) {
	const at = Math.min(value, 1) * 100;
	return (
		<div className="relative h-1.5 overflow-hidden rounded-full bg-pressed">
			<meter
				aria-label={label}
				min={0}
				max={100}
				value={at}
				className="sr-only"
			/>
			<div
				className={`h-full rounded-full ${full ? "bg-failed" : "bg-ink"}`}
				style={{ width: `${at}%` }}
			/>
		</div>
	);
}
