import { Series } from "../columns/series.tsx";

const FILLS = ["bg-ink", "bg-ink-3", "bg-ink-3/45", "bg-ink-3/20"];

const sum = (values: readonly number[]) =>
	values.reduce((all, one) => all + one, 0);

function Legend({
	parts,
}: {
	parts: readonly { name: string; value: string; fill: string | undefined }[];
}) {
	return (
		<dl className="grid grid-cols-1 wrap-anywhere">
			{parts.map(({ name, value, fill }) => (
				<div
					key={name}
					className="flex items-center gap-3 py-2.5 text-body @min-[900px]/app:py-2"
				>
					<dt className="flex min-w-0 flex-1 items-center gap-3 text-ink">
						<span className="flex w-4.5 shrink-0 justify-center">
							<span className={`size-3 rounded ${fill}`} />
						</span>
						{name}
					</dt>
					<dd className="text-ink-2 text-small tabular-nums">{value}</dd>
				</div>
			))}
		</dl>
	);
}

/** One share of a whole. */
export interface Share {
	name: string;
	/** Its size, in the unit of the others. A share of zero is only in the list below the bar. */
	value: number;
}

/** One bar of the shares of a whole, with their names and sizes below. */
export function Shares({
	title,
	note,
	parts,
	format,
}: {
	title: string;
	/** What stands across from the title, such as the size of the whole. */
	note?: string;
	/** The shares, up to 4. The last has the lightest fill, such as for what is free. */
	parts: readonly Share[];
	format: (value: number) => string;
}) {
	const whole = sum(parts.map(({ value }) => value));
	const filled = parts.map((part, at) => ({
		...part,
		fill: at === parts.length - 1 ? FILLS.at(-1) : FILLS[at],
	}));
	return (
		<section aria-label={title}>
			<div className="flex flex-wrap justify-between gap-x-3 wrap-anywhere text-ink-3 text-small">
				<h2>{title}</h2>
				{note && <span className="tabular-nums">{note}</span>}
			</div>
			<div
				aria-hidden
				className="mt-2.5 mb-1 flex h-3 gap-0.5 overflow-hidden rounded-full"
			>
				{filled
					.filter(({ value }) => value > 0)
					.map(({ name, value, fill }) => (
						<span
							key={name}
							className={`min-w-1 ${fill}`}
							style={{ flexGrow: value / whole, flexBasis: 0 }}
						/>
					))}
			</div>
			<Legend
				parts={filled.map(({ name, value, fill }) => ({
					name,
					value: format(value),
					fill,
				}))}
			/>
		</section>
	);
}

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
	const highest = Math.max(...columns.map(({ values }) => sum(values))) || 1;
	const points = columns.map(({ name, short, values }) => {
		const legend = parts.map((name, at) => ({
			name,
			value: format(values[at] ?? 0),
			fill: FILLS[at],
		}));
		return {
			name,
			short,
			total: format(sum(values)),
			label: `${name}, ${legend.map((part) => `${part.name} ${part.value}`).join(", ")}`,
			bar: (selected: boolean) => (
				<span className="flex w-full h-40 flex-col items-center justify-end gap-0.5 border-pressed border-b">
					{values
						.map((value, at) => ({ value, at }))
						.filter(({ value }) => value > 0)
						.toReversed()
						.map(({ value, at }) => (
							<span
								key={at}
								className={`w-3/5 max-w-6 transition-opacity first:rounded-t ${FILLS[at]} ${selected ? "" : "opacity-60"}`}
								style={{ height: `${(value / highest) * 92}%` }}
							/>
						))}
				</span>
			),
			details: (
				<div className="mt-2">
					<Legend parts={legend} />
				</div>
			),
		};
	});
	return <Series title={title} points={points} />;
}
