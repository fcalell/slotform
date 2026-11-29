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
