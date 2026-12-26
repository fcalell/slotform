import { useMemo, useState } from "react";
import { useColumns } from "../../lib/columns.ts";
import type { Tell } from "../row/index.tsx";

/** One column of a large table. The first one names the row. */
export interface GridColumn<Item> {
	key: string;
	name: string;
	/** Its values stand at the end, such as amounts. */
	end?: boolean;
	/** It is hidden until the person chooses it. */
	extra?: boolean;
	value: (item: Item) => string;
	/** What the rows are sorted by. Without it the column cannot be sorted. */
	order?: (item: Item) => string | number;
	/** What the value means. */
	tell?: (item: Item) => Tell | undefined;
}

interface Sort {
	key: string;
	down: boolean;
}

/** Holds how a `Grid` is sorted, which columns it shows and which page it is on. The device keeps the columns, under `label`. */
export function useGrid<Item>(
	label: string,
	columns: readonly GridColumn<Item>[],
) {
	const named = useMemo(
		() => columns.map((column) => ({ ...column, hidden: column.extra })),
		[columns],
	);
	const { shown, toggle } = useColumns(named, label);
	const [sort, setSort] = useState<Sort>();
	const [page, setPage] = useState(0);
	const sortBy = (next: Sort | undefined) => {
		setPage(0);
		setSort(next);
	};
	return {
		label,
		columns,
		shown,
		toggle,
		sort,
		sortBy,
		page,
		setPage,
		ordered: (items: readonly Item[]) => {
			const by = columns.find(({ key }) => key === sort?.key)?.order;
			if (!by || !sort) return items;
			return items.toSorted((a, b) => {
				const [one, two] = [by(a), by(b)];
				return (one < two ? -1 : one > two ? 1 : 0) * (sort.down ? -1 : 1);
			});
		},
	};
}

/** What `useGrid` holds. */
export type GridState<Item> = ReturnType<typeof useGrid<Item>>;
