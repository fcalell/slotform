import { useEffect, useState } from "react";
import { isTabbable } from "./focus.ts";

interface Opened {
	element: HTMLElement;
	again: string | undefined;
}

function againOf(element: HTMLElement): string | undefined {
	if (element.id) return `#${CSS.escape(element.id)}`;
	const focus = element.dataset.focus;
	if (focus !== undefined) return `[data-focus="${CSS.escape(focus)}"]`;
	const label = element.getAttribute("aria-label");
	if (label) return `${element.localName}[aria-label="${CSS.escape(label)}"]`;
	return undefined;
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
	if (!was.again) return null;
	return (
		Array.from(document.querySelectorAll<HTMLElement>(was.again)).find(
			isTabbable,
		) ?? null
	);
}

function lost(): boolean {
	const active = document.activeElement;
	return active === null || active === document.body || !active.isConnected;
}

/** The control a layer was opened from, read as it opens: where the layer closes and leaves focus nowhere, focus goes back to it, or to the control standing in its place (the same id, `data-focus` or name), if one still does. */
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
