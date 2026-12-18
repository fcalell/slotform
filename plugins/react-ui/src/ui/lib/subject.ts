import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";

interface Reading {
	id: string;
	offset: number;
}

const MARK = "data-row";

const topOf = (holder: HTMLElement | null) =>
	holder ? holder.getBoundingClientRect().top : 0;

const rowOf = (mark: Element) => mark.closest("tr") ?? mark;

function readingIn(box: HTMLElement, holder: HTMLElement | null) {
	const top = topOf(holder);
	for (const mark of box.querySelectorAll(`[${MARK}]`)) {
		const row = rowOf(mark).getBoundingClientRect();
		if (row.bottom <= top) continue;
		const id = mark.getAttribute(MARK);
		return id === null ? null : { id, offset: row.top - top };
	}
	return null;
}

/** Keeps the record the viewer reads at the top of the scrolling region across a change of `form`: the record, by id, the viewer last scrolled to stays at the same offset once the other form has drawn, whatever index it now has. */
export function useReadingKept(
	box: RefObject<HTMLElement | null>,
	holder: HTMLElement | null,
	form: unknown,
) {
	const reading = useRef<Reading | null>(null);
	const drawn = useRef(form);
	useEffect(() => {
		const scroller: HTMLElement | Window = holder ?? window;
		const note = () => {
			if (box.current) reading.current = readingIn(box.current, holder);
		};
		scroller.addEventListener("scroll", note, { passive: true });
		return () => scroller.removeEventListener("scroll", note);
	}, [box, holder]);
	useLayoutEffect(() => {
		if (drawn.current === form) return;
		drawn.current = form;
		const at = reading.current;
		if (!at || !box.current) return;
		const mark = box.current.querySelector(`[${MARK}="${CSS.escape(at.id)}"]`);
		if (!mark) return;
		const moved =
			rowOf(mark).getBoundingClientRect().top - topOf(holder) - at.offset;
		if (holder) holder.scrollTop += moved;
		else window.scrollBy(0, moved);
	}, [box, holder, form]);
}
