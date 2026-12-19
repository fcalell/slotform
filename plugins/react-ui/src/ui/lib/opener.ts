import { useEffect, useState } from "react";
import { isTabbable } from "./focus.ts";

interface Opened {
	element: HTMLElement;
	again: readonly string[];
}

function againOf(element: HTMLElement): string[] {
	const focus = element.dataset.focus;
	const label = element.getAttribute("aria-label");
	return [
		element.id ? `#${CSS.escape(element.id)}` : null,
		focus === undefined ? null : `[data-focus="${CSS.escape(focus)}"]`,
		label ? `${element.localName}[aria-label="${CSS.escape(label)}"]` : null,
	].filter((each) => each !== null);
}

function opened(): Opened | null {
	if (typeof document === "undefined") return null;
	const element = document.activeElement;
	if (!(element instanceof HTMLElement) || element === document.body)
		return null;
	return { element, again: againOf(element) };
}

function backTo(was: Opened | null): HTMLElement | null {
	if (!was) return null;
	if (was.element.isConnected && isTabbable(was.element)) return was.element;
	for (const again of was.again) {
		const found = Array.from(
			document.querySelectorAll<HTMLElement>(again),
		).find(isTabbable);
		if (found) return found;
	}
	return null;
}
function lost(): boolean {
	const active = document.activeElement;
	return active === null || active === document.body || !active.isConnected;
}

/** The control a layer was opened from, read as it opens: where the layer closes and leaves focus nowhere, focus goes back to it, or to the control standing in its place (the same id, else `data-focus`, else name), if one still does. */
export function useOpener(open: boolean): () => HTMLElement | null {
	const [was, setWas] = useState(open);
	const [opener, setOpener] = useState(() => (open ? opened() : null));
	if (open !== was) {
		setWas(open);
		if (open) setOpener(opened());
	}
	useEffect(() => {
		if (open || !opener) return;
		const frame = requestAnimationFrame(() => {
			if (lost()) backTo(opener)?.focus({ preventScroll: true });
		});
		return () => cancelAnimationFrame(frame);
	}, [open, opener]);
	return () => backTo(opener);
}
