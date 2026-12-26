import { useState } from "react";

const WIDTH = 100;
const HEIGHT = 96;
const EDGE = 6;

/** A line of measured values. The one under the pointer, or the last, stands at the end of the title. */
export function Trace({
	title,
	values,
	unit,
	nameOf,
}: {
	title: string;
	/** Two or more, the oldest first. */
	values: readonly number[];
	unit: string;
	/** When a value was measured, such as "14:00". */
	nameOf: (index: number) => string;
}) {
	const last = values.length - 1;
	const [chosen, setChosen] = useState<number>();
	const picked = Math.min(chosen ?? last, last);
	const low = Math.min(...values);
	const high = Math.max(...values);
	const xOf = (index: number) => (index / (last || 1)) * WIDTH;
	const yOf = (value: number) =>
		HEIGHT - EDGE - ((value - low) / (high - low || 1)) * (HEIGHT - 2 * EDGE);
	const shown = values[picked] ?? 0;
	const marks = [0, Math.round(last / 2), last];
	return (
		<section aria-label={title}>
			<div className="mb-0.5 flex justify-between text-ink-3 text-small">
				<h2>{title}</h2>
				<span className="text-ink-2 tabular-nums">
					{nameOf(picked)}{" "}
					<span className="font-semibold text-ink">
						{shown}
						{unit}
					</span>
				</span>
			</div>
			<div className="mt-3 flex gap-3">
				<div className="relative min-w-0 flex-1 rounded-lg has-focus-visible:outline-2 has-focus-visible:outline-stone">
					<svg
						viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
						preserveAspectRatio="none"
						className="block h-24 w-full overflow-visible"
						aria-hidden
					>
						{["low", "high"].map((end) => (
							<line
								key={end}
								x1={0}
								x2={WIDTH}
								y1={yOf(end === "low" ? low : high)}
								y2={yOf(end === "low" ? low : high)}
								vectorEffect="non-scaling-stroke"
								className="stroke-pressed"
							/>
						))}
						<polyline
							points={values
								.map((value, index) => `${xOf(index)},${yOf(value)}`)
								.join(" ")}
							fill="none"
							strokeWidth={2}
							strokeLinecap="round"
							strokeLinejoin="round"
							vectorEffect="non-scaling-stroke"
							className="stroke-ink"
						/>
					</svg>
					<span
						className="pointer-events-none absolute size-2.5 -translate-1/2 rounded-full bg-ink ring-2 ring-page"
						style={{ left: `${xOf(picked)}%`, top: `${yOf(shown)}px` }}
					/>
					<input
						type="range"
						aria-label={title}
						aria-valuetext={`${nameOf(picked)}, ${shown}${unit}`}
						min={0}
						max={last}
						value={picked}
						onChange={(event) => setChosen(event.target.valueAsNumber)}
						onPointerMove={(event) => {
							const { left, width } =
								event.currentTarget.getBoundingClientRect();
							const at = Math.round(((event.clientX - left) / width) * last);
							setChosen(Math.max(0, Math.min(last, at)));
						}}
						onPointerLeave={() => setChosen(undefined)}
						className="absolute inset-0 h-full w-full cursor-crosshair opacity-0"
					/>
				</div>
				<div className="-my-1 flex h-26 flex-col justify-between text-right text-ink-2 text-small tabular-nums">
					<span>{high > low && `${high}${unit}`}</span>
					<span>
						{low}
						{unit}
					</span>
				</div>
			</div>
			<div className="mt-1.5 flex gap-3 text-ink-2 text-small tabular-nums">
				<div className="flex min-w-0 flex-1 justify-between">
					{marks.map((index, place) => (
						<span key={place}>{nameOf(index)}</span>
					))}
				</div>
				<span aria-hidden className="invisible h-0">
					{high}
					{unit}
				</span>
			</div>
		</section>
	);
}
