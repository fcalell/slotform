import type { ReactNode } from "react";

export interface TableProps {
	head: readonly ReactNode[];
	/** Each row has as many cells as the head. The first cell names the row. */
	rows: readonly (readonly ReactNode[])[];
	/** The index of the row to choose. */
	best?: number;
}

/** A small table inside a text. It moves sideways where it has no room. */
export function Table({ head, rows, best }: TableProps) {
	return (
		<div className="-mx-3 overflow-x-auto">
			<table className="w-full text-small tabular-nums">
				<thead>
					<tr className="text-ink-3">
						{head.map((name, column) => (
							<th
								key={column}
								className={`whitespace-nowrap px-1.5 pb-1 font-normal first:pl-3 last:pr-3 ${column === 0 ? "text-left" : "text-right"}`}
							>
								{name}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{rows.map((row, index) => (
						<tr
							key={index}
							className={index === best ? "bg-surface text-ink" : "text-ink-2"}
						>
							{row.map((cell, column) => (
								<td
									key={column}
									className={`h-10 whitespace-nowrap px-1.5 first:rounded-l-xl first:pl-3 last:rounded-r-xl last:pr-3 ${column === 0 ? "font-semibold text-ink" : "text-right"}`}
								>
									{cell}
								</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}
