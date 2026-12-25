import { Tooltip } from "@base-ui/react/tooltip";
import { useEffect, useState } from "react";
import { useCoarse } from "../../../lib/media.ts";
import { hid, recently } from "../../../lib/rest.ts";
import { NamePopup, SHOW_AFTER } from "../../atoms/button/glyph.tsx";

function cutOf(element: Element): boolean | null {
	const style = getComputedStyle(element);
	if (style.textOverflow === "ellipsis")
		return element.scrollWidth > element.clientWidth;
	if (style.webkitLineClamp !== "none")
		return element.scrollHeight > element.clientHeight;
	return null;
}

function cutAbove(target: Element): Element | null {
	for (let up: Element | null = target; up; up = up.parentElement) {
		const cut = cutOf(up);
		if (cut !== null) return cut ? up : null;
	}
	return null;
}

function cutWithin(target: Element): Element | null {
	return (
		cutAbove(target) ??
		[...target.querySelectorAll("*")].find((e) => cutOf(e) === true) ??
		null
	);
}

function named(element: Element): boolean {
	return element.closest("[title]") !== null;
}

/** The one tooltip for text that is cut: a pointer resting on it or the keyboard reaching it shows the whole text; Escape, a press, a scroll or leaving hides it; touch draws none. */
export function CutText() {
	const touch = useCoarse();
	const [shown, setShown] = useState<{
		element: Element;
		instant: boolean;
	} | null>(null);

	useEffect(() => {
		if (touch) return;
		let timer: number | undefined;
		let open: Element | null = null;
		const show = (element: Element | null, instant: boolean) => {
			open = element && !named(element) ? element : null;
			setShown(open && { element: open, instant });
		};
		const hide = () => {
			window.clearTimeout(timer);
			if (!open) return;
			show(null, false);
			hid();
		};
		const onMove = (event: Event) => {
			if (!(event instanceof PointerEvent) || event.pointerType === "touch")
				return;
			const target = event.target;
			if (!(target instanceof Element)) return;
			if (open?.contains(target)) return;
			hide();
			const rest = recently() ? 0 : SHOW_AFTER;
			timer = window.setTimeout(
				() => show(target.isConnected ? cutAbove(target) : null, rest === 0),
				rest,
			);
		};
		const onFocus = (event: Event) => {
			hide();
			const target = event.target;
			if (target instanceof Element && target.matches(":focus-visible"))
				show(cutWithin(target), true);
		};
		const onKey = (event: Event) => {
			if (event instanceof KeyboardEvent && event.key === "Escape") hide();
		};
		const options = { capture: true, passive: true };
		const on: [string, EventListener][] = [
			["pointermove", onMove],
			["pointerdown", hide],
			["pointerleave", hide],
			["scroll", hide],
			["wheel", hide],
			["focusin", onFocus],
			["focusout", hide],
			["keydown", onKey],
		];
		for (const [type, fn] of on) document.addEventListener(type, fn, options);
		document.documentElement.addEventListener("pointerleave", hide);
		return () => {
			hide();
			for (const [type, fn] of on)
				document.removeEventListener(type, fn, options);
			document.documentElement.removeEventListener("pointerleave", hide);
		};
	}, [touch]);

	if (!shown) return null;
	return (
		<Tooltip.Root open>
			<NamePopup cut anchor={shown.element} instant={shown.instant}>
				{shown.element.textContent}
			</NamePopup>
		</Tooltip.Root>
	);
}
