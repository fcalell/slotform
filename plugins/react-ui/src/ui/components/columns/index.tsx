import { Series } from "./series.tsx";

/** One column of a chart. */
export interface Column {
	/** Its whole name, such as "12 May". */
	name: string;
	/** What stands under it. */
	short: string;
	value: number;
}

/** A small chart of columns. The value of the one under the pointer or the focus stands at the end of its title. */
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
	const highest = Math.max(...columns.map(({ value }) => value)) || 1;
	const points = columns.map(({ name, short, value }) => {
		const total = format(value);
		return {
			name,
			short,
			total,
			label: `${name}, ${total}`,
			bar: (selected: boolean) => (
				<span
					className={`flex w-full items-end justify-center border-pressed border-b ${tall ? "h-52" : "h-24"}`}
				>
					<span
						className={`w-3/5 max-w-6 rounded-t transition-colors ${selected ? "bg-ink" : "bg-ink-3"}`}
						style={{ height: `${(value / highest) * 100}%` }}
					/>
				</span>
			),
		};
	});
	return <Series title={title} points={points} />;
}
