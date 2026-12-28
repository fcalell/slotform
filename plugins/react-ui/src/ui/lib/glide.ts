import { type RefObject, useLayoutEffect, useRef } from "react";

const SETTLE = { duration: 220, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" };

const still = () =>
	window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const slide = (row: HTMLElement, from: number) => {
	if (Math.abs(from) < 1 || still()) return;
	row.animate(
		[{ transform: `translateY(${from}px)` }, { transform: "translateY(0)" }],
		{ ...SETTLE, composite: "add" },
	);
};

export type Lifted = { at: number; top: number; from: number; y: number };

export const topOf = (row: HTMLElement) => row.offsetTop;

export function useGlide(
	list: RefObject<HTMLElement | null>,
	lifted: Lifted | undefined,
) {
	const tops = useRef(new Map<Element, number>());
	const carried = useRef<{ row: HTMLElement; by: number }>(undefined);
	useLayoutEffect(() => {
		const rows = [...(list.current?.children ?? [])] as HTMLElement[];
		const was = tops.current;
		tops.current = new Map(rows.map((row) => [row, topOf(row)]));
		const held = lifted && rows[lifted.at];
		if (carried.current && carried.current.row !== held) {
			const { row, by } = carried.current;
			row.style.transform = "";
			carried.current = undefined;
			slide(row, (was.get(row) ?? topOf(row)) + by - topOf(row));
			was.delete(row);
		}
		for (const row of rows) {
			if (row === held) continue;
			slide(row, (was.get(row) ?? topOf(row)) - topOf(row));
		}
		if (!held) return;
		const end = (list.current?.offsetHeight ?? 0) - held.offsetHeight;
		const top = Math.min(Math.max(lifted.top + lifted.y - lifted.from, 0), end);
		const by = top - topOf(held);
		held.style.transform = `translateY(${by}px)`;
		carried.current = { row: held, by };
	});
}

export function placeOf(rows: HTMLElement[], at: number, top: number) {
	const held = rows[at];
	if (!held) return at;
	const end = top + held.offsetHeight;
	return rows.filter((row, index) => {
		if (index === at) return false;
		const middle = topOf(row) + row.offsetHeight / 2;
		return index < at ? top >= middle : end > middle;
	}).length;
}
