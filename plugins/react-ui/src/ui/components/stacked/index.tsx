import { useState } from "react";
import { rove } from "../../lib/rove.ts";

const FILLS = ["bg-ink", "bg-ink-3", "bg-ink-3/45", "bg-ink-3/20"];

const sum = (values: readonly number[]) =>
	values.reduce((all, one) => all + one, 0);

/** One column of a stacked chart. */
export interface StackedColumn {
	/** Its whole name, such as "Week of 12 April". */
	name: string;
	/** What stands under it. */
	short: string;
	/** One value for each part, in the order of the parts. */
	values: readonly number[];
}

/** A chart of columns that are made of parts. The parts of the one under the pointer or the focus are listed below. */
export function Stacked({
	title,
	parts,
	columns,
	format,
}: {
	title: string;
	/** The names of the parts, up to 4. The first stands at the foot of a column. */
	parts: readonly string[];
	columns: readonly StackedColumn[];
	format: (value: number) => string;
}) {
	const last = columns.length - 1;
	const [chosen, setChosen] = useState<number>();
	const picked = Math.min(chosen ?? last, last);
	const highest = Math.max(...columns.map(({ values }) => sum(values))) || 1;
	const shown = columns[picked];
	return (
		<section aria-label={title}>
			<div className="flex justify-between text-ink-3 text-small">
				<h2>{title}</h2>
				{shown && (
					<span role="status" className="text-ink-2 tabular-nums">
						{shown.name}{" "}
						<span className="font-semibold text-ink">
							{format(sum(shown.values))}
						</span>
					</span>
				)}
			</div>
			<div
				role="toolbar"
				aria-label={title}
				onKeyDown={rove}
				className="mt-3 flex"
			>
				{columns.map(({ name, short, values }, index) => (
					<button
						key={name}
						type="button"
						aria-pressed={index === picked}
						aria-label={`${name}, ${values.map((value, at) => `${parts[at]} ${format(value)}`).join(", ")}`}
						tabIndex={index === picked ? 0 : -1}
						onClick={() => setChosen(index)}
						onPointerEnter={() => setChosen(index)}
						onFocus={() => setChosen(index)}
						className="min-w-0 flex-1 rounded-lg"
					>
						<span className="flex h-40 flex-col items-center justify-end gap-0.5 border-pressed border-b">
							{values
								.map((value, at) => ({ value, at }))
								.toReversed()
								.map(({ value, at }) => (
									<span
										key={at}
										className={`w-3/5 max-w-6 transition-opacity first:rounded-t ${FILLS[at]} ${index === picked ? "" : "opacity-60"}`}
										style={{ height: `${(value / highest) * 92}%` }}
									/>
								))}
						</span>
						<span
							className={`block pt-1.5 text-center text-small ${index === picked ? "font-semibold text-ink" : "text-ink-2"}`}
						>
							{short}
						</span>
					</button>
				))}
			</div>
			<dl className="mt-4 grid gap-1.5 text-small">
				{parts.map((part, at) => (
					<div key={part} className="flex items-center gap-3">
						<dt className="flex min-w-0 flex-1 items-center gap-3 text-ink">
							<span className="flex w-4.5 justify-center">
								<span className={`size-3 rounded ${FILLS[at]}`} />
							</span>
							{part}
						</dt>
						<dd className="text-ink-2 tabular-nums">
							{format(shown?.values[at] ?? 0)}
						</dd>
					</div>
				))}
			</dl>
		</section>
	);
}
