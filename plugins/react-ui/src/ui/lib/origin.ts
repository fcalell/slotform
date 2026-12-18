import { type RefObject, useEffect } from "react";

const MARK = "data-row";

interface Origin {
	id: string;
	href: string;
	offset: number;
}

const shownOf = (box: HTMLElement) => box.getClientRects().length > 0;

function openedFrom(target: EventTarget | null, scroller: HTMLElement) {
	const link = target instanceof Element ? target.closest("a[href]") : null;
	const row = link?.closest(`[${MARK}]`);
	const id = row?.getAttribute(MARK);
	const href = link?.getAttribute("href");
	if (!row || !id || !href) return null;
	return {
		id,
		href,
		offset:
			row.getBoundingClientRect().top - scroller.getBoundingClientRect().top,
	};
}

function restore(box: HTMLElement, scroller: HTMLElement, origin: Origin) {
	const row = box.querySelector(`[${MARK}="${CSS.escape(origin.id)}"]`);
	if (!row) return;
	scroller.scrollTop +=
		row.getBoundingClientRect().top -
		scroller.getBoundingClientRect().top -
		origin.offset;
	const active = document.activeElement;
	if (active && active !== document.body && active.isConnected) return;
	const links = Array.from(row.querySelectorAll<HTMLElement>("a[href]"));
	const link =
		links.find((one) => one.getAttribute("href") === origin.href) ?? links[0];
	link?.focus({ preventScroll: true });
}

/** Keeps the row a record was opened from in a place's Pane: when the Pane, hidden while the record stood alone, is shown again, that row, by id, stands at the offset it was opened from and takes focus where focus left with the record. */
export function useOriginKept(
	pane: RefObject<HTMLElement | null>,
	scroller: HTMLElement | null,
	place: boolean,
) {
	useEffect(() => {
		const box = pane.current;
		if (!place || !box || !scroller) return;
		let origin: Origin | null = null;
		let shown = shownOf(box);
		const opened = (event: Event) => {
			origin = openedFrom(event.target, scroller) ?? origin;
		};
		const watch = new ResizeObserver(() => {
			const now = shownOf(box);
			if (now === shown) return;
			shown = now;
			if (now && origin) restore(box, scroller, origin);
		});
		box.addEventListener("click", opened, true);
		watch.observe(box);
		return () => {
			box.removeEventListener("click", opened, true);
			watch.disconnect();
		};
	}, [pane, scroller, place]);
}
