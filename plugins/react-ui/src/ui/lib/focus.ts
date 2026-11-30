import { type RefObject, useEffect, useRef } from "react";

export function isTabbable(element: HTMLElement): boolean {
	return (
		element.tabIndex >= 0 &&
		!("disabled" in element && element.disabled) &&
		element.closest('[hidden], [inert], [aria-hidden="true"]') === null &&
		element.checkVisibility()
	);
}

export function firstTabbable(
	root: HTMLElement | null,
	only?: string,
): HTMLElement | undefined {
	const all = root?.querySelectorAll<HTMLElement>("*") ?? [];
	return Array.from(all).find(
		(element) => isTabbable(element) && (!only || element.matches(only)),
	);
}

export function focusFirst(root: HTMLElement | null, only?: string): boolean {
	const first = firstTabbable(root, only);
	first?.focus();
	return first !== undefined;
}

export const FIELDS =
	"input, textarea, select, [role='combobox'], [role='radio'], [role='checkbox'], [role='option'], [role='switch']";

function trackHold(
	region: () => HTMLElement | null,
	hold: { current: boolean },
): () => void {
	const follow = (event: Event) => {
		hold.current =
			event.target instanceof Node &&
			(region()?.contains(event.target) ?? false);
	};
	document.addEventListener("focusin", follow, true);
	document.addEventListener("pointerdown", follow, true);
	return () => {
		document.removeEventListener("focusin", follow, true);
		document.removeEventListener("pointerdown", follow, true);
	};
}

export function useFootFocus(region: RefObject<HTMLElement | null>) {
	const held = useRef(false);
	useEffect(() => trackHold(() => region.current, held), [region]);
	useEffect(() => {
		if (held.current && document.activeElement === document.body) {
			held.current = false;
			focusFirst(region.current, "input, textarea");
		}
	});
}

const OPENER_WINDOW = 1000;
let opener: { element: HTMLElement | null; at: number } | undefined;

export function expandedTrigger(): HTMLElement | null {
	const all = document.querySelectorAll<HTMLElement>(
		'[aria-expanded="true"]:is([aria-haspopup], [role="combobox"])',
	);
	return all.item(all.length - 1);
}

export function rememberOpener(element: HTMLElement | null) {
	opener = { element, at: Date.now() };
}

export function pendingOpener(): HTMLElement | null {
	return opener && Date.now() - opener.at <= OPENER_WINDOW
		? opener.element
		: null;
}

function claimOpener(): HTMLElement | null {
	const held = pendingOpener();
	opener = undefined;
	return held;
}

function focusPage(): void {
	let moved = false;
	const note = () => {
		moved = true;
	};
	document.addEventListener("focusin", note, true);
	const attempt = (left: number) => {
		if (!moved) {
			for (const page of document.querySelectorAll<HTMLElement>("[data-page]"))
				if (focusFirst(page)) break;
			if (!moved && left > 0) {
				setTimeout(() => attempt(left - 1), 100);
				return;
			}
		}
		document.removeEventListener("focusin", note, true);
	};
	attempt(5);
}

export function useReturnFocus(
	open: boolean,
	region: RefObject<HTMLElement | null>,
) {
	const held = useRef(false);
	const turn = useRef(0);
	useEffect(() => trackHold(() => region.current, held), [region]);
	useEffect(() => {
		if (!open) return;
		const mine = ++turn.current;
		const active = document.activeElement;
		held.current =
			active === document.body || (region.current?.contains(active) ?? false);
		const from =
			claimOpener() ??
			(active instanceof HTMLElement &&
			active !== document.body &&
			!region.current?.contains(active)
				? active
				: null);
		let frames = 0;
		const settle = () => {
			if (turn.current !== mine) return;
			if (region.current && frames++ < 120) {
				requestAnimationFrame(settle);
				return;
			}
			if (!held.current || document.activeElement !== document.body) return;
			held.current = false;
			if (from?.isConnected && isTabbable(from)) from.focus();
			else focusPage();
		};
		return () => {
			setTimeout(settle, 0);
		};
	}, [open, region]);
}

export function usePaneFocus(pane: HTMLElement | null) {
	useEffect(() => {
		if (!pane) return;
		const from = document.activeElement?.closest("[data-page]");
		if (!from || from === pane || pane.contains(from)) return;
		focusFirst(pane);
	}, [pane]);
}
