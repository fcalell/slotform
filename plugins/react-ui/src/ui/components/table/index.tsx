import { isValidElement, type ReactNode } from "react";

export interface TableProps {
	head: readonly ReactNode[];
	/** Each row has as many cells as the head. The first cell names the row. */
	rows: readonly (readonly ReactNode[])[];
	/** The index of the row to choose. */
	best?: number;
}

const HELD =
	"sticky left-0 z-10 after:pointer-events-none after:absolute after:inset-y-0 after:left-full after:w-3 after:bg-linear-to-r after:from-page after:to-transparent";

const NUMBER = /^[^\p{L}\d]*\d/u;

const textOf = (node: ReactNode): string => {
	if (typeof node === "string" || typeof node === "number") return String(node);
	if (Array.isArray(node)) return node.map(textOf).join("");
	return isValidElement<{ children?: ReactNode }>(node)
		? textOf(node.props.children)
		: "";
};

const counts = (cells: readonly ReactNode[]) => {
	const said = cells.map(textOf).filter(Boolean);
	return said.filter((text) => NUMBER.test(text)).length * 2 > said.length;
};

/** A small table inside a text. A column of numbers stands on the right, one of words on the left. It moves sideways where it has no room, and the names of the rows stay. */
export function Table({ head, rows, best }: TableProps) {
	const sides = head.map((_, column) =>
		column > 0 && counts(rows.map((row) => row[column]))
			? "text-right"
			: "text-left",
	);
	return (
		<div className="sf-frame relative overflow-hidden">
			<div className="overflow-x-auto">
				<table className="w-full border-separate border-spacing-0 text-small tabular-nums [&_tr>*]:px-3 [&_tr>*:first-child]:ps-(--inset) [&_tr>*:last-child]:pe-(--inset)">
					<thead>
						<tr className="text-ink-2">
							{head.map((name, column) => (
								<th
									key={column}
									scope="col"
									className={`h-9 whitespace-nowrap bg-page font-normal ${sides[column]} ${column === 0 ? HELD : ""}`}
								>
									{name}
								</th>
							))}
						</tr>
					</thead>
					<tbody className="text-ink">
						{rows.map((row, index) => {
							const chosen = index === best;
							const look = `frame-rule h-10 py-2.5 align-top ${chosen ? "bg-surface" : "bg-page"}`;
							return (
								<tr key={index}>
									{row.map((cell, column) =>
										column === 0 ? (
											<th
												key={column}
												scope="row"
												className={`${look} ${HELD} text-left font-semibold ${chosen ? "after:from-surface" : ""}`}
											>
												<span className="block w-max max-w-44 whitespace-normal">
													{cell}
												</span>
											</th>
										) : (
											<td
												key={column}
												className={`${look} ${sides[column]} ${chosen ? "font-semibold" : ""}`}
											>
												<span
													className={
														sides[column] === "text-left"
															? "block w-max max-w-52 @min-[900px]/app:max-w-72 whitespace-normal"
															: "whitespace-nowrap"
													}
												>
													{cell}
												</span>
											</td>
										),
									)}
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>
		</div>
	);
}
