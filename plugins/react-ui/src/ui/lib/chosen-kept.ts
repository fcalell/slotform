import { useEffect } from "react";

const CHOSEN = "[data-selected]";

function inView(scroller: HTMLElement, chosen: Element): boolean {
	const view = scroller.getBoundingClientRect();
	const at = chosen.getBoundingClientRect();
	return at.right > view.left && at.left < view.right;
}

/** Keeps a sideways scroller's chosen region, the one marked `data-selected`, in view: brought into view when the choice changes, and kept there across a resize of the scroller while the viewer had it in view. */
export function useChosenKept(
	scroller: HTMLElement | null,
	chosen: string | undefined,
) {
	useEffect(() => {
		if (!scroller || chosen === undefined) return;
		const find = () => scroller.querySelector(CHOSEN);
		const reveal = () =>
			find()?.scrollIntoView({ inline: "nearest", block: "nearest" });
		reveal();
		let seen = true;
		const note = () => {
			const at = find();
			seen = at !== null && inView(scroller, at);
		};
		const watch = new ResizeObserver(() => {
			if (seen) reveal();
		});
		scroller.addEventListener("scroll", note, { passive: true });
		watch.observe(scroller);
		return () => {
			scroller.removeEventListener("scroll", note);
			watch.disconnect();
		};
	}, [scroller, chosen]);
}
