import { useState } from "react";
import { Rove } from "../../lib/rove.ts";

/** One column of a chart. */
export interface Column {
	/** Its whole name, such as "12 May". */
	name: string;
	/** What stands under it. */
	short: string;
	value: number;
}

const MOST_LABELS = 16;

/** A small chart of columns. Where they are many, only some have a label under them. The value of the one under the pointer or the focus stands at the end of its title. */
export function Columns({
	title,
	columns,
	format,
	tall,
}: {
	title: string;
	columns: readonly Column[];
	format: (value: number) => string;
	/** It is read from far away. */
	tall?: boolean;
}) {
	const last = columns.length - 1;
	const [chosen, setChosen] = useState<number>();
	const picked = Math.min(chosen ?? last, last);
	const highest = Math.max(...columns.map(({ value }) => value)) || 1;
	const every = Math.ceil(columns.length / MOST_LABELS);
	const shown = columns[picked];
	return (
		<section aria-label={title}>
			<div className="mb-0.5 flex justify-between text-ink-3 text-small">
				<h2>{title}</h2>
				{shown && (
					<span role="status" className="text-ink-2 tabular-nums">
						{shown.name}{" "}
						<span className="font-semibold text-ink">
							{format(shown.value)}
						</span>
					</span>
				)}
			</div>
			<div role="toolbar" aria-label={title} className="mt-3 flex">
				<Rove.Root>
					{columns.map(({ name, short, value }, index) => (
						<Rove.Item
							value={name}
							preferred={index === picked}
							key={name}
							type="button"
							aria-label={`${name}, ${format(value)}`}
							aria-pressed={index === picked}
							onClick={() => setChosen(index)}
							onPointerEnter={() => setChosen(index)}
							onFocus={() => setChosen(index)}
							className="flex min-w-0 flex-1 flex-col rounded-lg"
						>
							<span
								className={`flex w-full items-end justify-center border-pressed border-b ${tall ? "h-52" : "h-24"}`}
							>
								<span
									className={`w-3/5 max-w-6 rounded-t transition-colors ${index === picked ? "bg-ink" : "bg-ink-3"}`}
									style={{ height: `${(value / highest) * 100}%` }}
								/>
							</span>
							<span
								className={`flex w-full justify-center pt-1.5 text-small ${index === picked ? "font-semibold text-ink" : "text-ink-2"}`}
							>
								{(last - index) % every === 0 ? short : "\u00a0"}
							</span>
						</Rove.Item>
					))}
				</Rove.Root>
			</div>
		</section>
	);
}
