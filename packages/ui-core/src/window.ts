export const VIRTUAL_FROM = 50;

export function reachesEnd(last: number, count: number): boolean {
	return count >= VIRTUAL_FROM && last >= count - 1;
}

export const OVERSCAN = 8;

export interface Placed {
	index: number;
	start: number;
	end: number;
}

export type WindowEntry = { row: number } | { space: number; before: number };

export function windowEntries(
	placed: readonly Placed[],
	count: number,
	total: number,
	gap: number,
): WindowEntry[] {
	const entries: WindowEntry[] = [];
	const space = (height: number, before: number) => {
		if (height > 0) entries.push({ space: height, before });
	};
	if (placed.length === 0) {
		space(total, count);
		return entries;
	}
	let last: Placed | undefined;
	for (const row of placed) {
		if (!last) space(row.start - gap, row.index);
		else if (row.index > last.index + 1) {
			space(row.start - last.end - 2 * gap, row.index);
		}
		entries.push({ row: row.index });
		last = row;
	}
	if (last && last.index < count - 1) space(total - last.end - gap, count);
	return entries;
}

export function ranged(
	range: {
		startIndex: number;
		endIndex: number;
		overscan: number;
		count: number;
	},
	keep: readonly (number | undefined)[],
): number[] {
	const { startIndex, endIndex, overscan, count } = range;
	const set = new Set<number>();
	for (
		let i = Math.max(0, startIndex - overscan);
		i <= Math.min(count - 1, endIndex + overscan);
		i++
	) {
		set.add(i);
	}
	for (const i of keep) {
		if (i !== undefined && Number.isInteger(i) && i >= 0 && i < count) {
			set.add(i);
		}
	}
	return [...set].sort((a, b) => a - b);
}

export function pagesCovering(
	indices: readonly number[],
	size: number,
	total: number,
): number[] {
	const pages = new Set<number>();
	for (const index of indices) {
		if (index >= 0 && index < total) pages.add(Math.floor(index / size));
	}
	return [...pages].sort((a, b) => a - b);
}

/** One numbered page of a window of `total` rows: the page asked for, held between 1 and the last, how many pages there are, and the indices of its rows. */
export function numberedPage(
	asked: number,
	size: number,
	total: number,
): { page: number; pages: number; indices: number[] } {
	const pages = Math.max(1, Math.ceil(total / size));
	const page = Math.min(Math.max(1, Math.trunc(asked) || 1), pages);
	const start = (page - 1) * size;
	const end = Math.min(start + size, total);
	return {
		page,
		pages,
		indices: Array.from({ length: end - start }, (_, at) => start + at),
	};
}

/** The numbered pages a pager links: the first, the last, and those within `around` of the current one, with `null` where a run is left out. */
export function pagerPages(
	page: number,
	pages: number,
	around = 1,
): (number | null)[] {
	const shown: (number | null)[] = [];
	for (let at = 1; at <= pages; at++) {
		if (at === 1 || at === pages || Math.abs(at - page) <= around)
			shown.push(at);
		else if (shown.at(-1) !== null) shown.push(null);
	}
	return shown;
}
