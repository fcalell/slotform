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

export function useGlide(
	list: RefObject<HTMLElement | null>,
	lifted: number | undefined,
) {
	const tops = useRef(new Map<HTMLElement, number>());
	useLayoutEffect(() => {
		const parent = list.current;
		if (!parent) return;
		const was = tops.current;
		tops.current = new Map();
		for (const row of parent.children) {
			if (!(row instanceof HTMLElement)) continue;
			const top = row.offsetTop;
			tops.current.set(row, top);
			if (lifted !== undefined && parent.children[lifted] === row) {
				const end = parent.offsetHeight - row.offsetHeight - top;
				row.style.transform = `translateY(clamp(${-top}px, var(--drag-y, 0px), ${end}px))`;
			} else {
				row.style.transform = "";
				slide(row, (was.get(row) ?? top) - top);
			}
		}
	});
}
