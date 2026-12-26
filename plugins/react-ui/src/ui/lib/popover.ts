import { useEffect, useRef, useState } from "react";

const standing: object[] = [];

export function usePopover() {
	const [open, setOpen] = useState(false);
	const box = useRef<HTMLSpanElement>(null);
	const opener = useRef<HTMLElement>(null);
	useEffect(() => {
		if (!open) {
			if (document.activeElement === document.body)
				opener.current?.focus({ preventScroll: true });
			opener.current = null;
			return;
		}
		opener.current =
			box.current?.querySelector<HTMLElement>("[aria-expanded=true]") ?? null;
		const self = {};
		standing.push(self);
		const onDown = (event: Event) => {
			if (event.target instanceof Node && !box.current?.contains(event.target))
				setOpen(false);
		};
		const onKey = (event: KeyboardEvent) => {
			if (event.key !== "Escape" || standing.at(-1) !== self) return;
			event.stopImmediatePropagation();
			setOpen(false);
		};
		window.addEventListener("pointerdown", onDown);
		window.addEventListener("focusin", onDown);
		window.addEventListener("keydown", onKey, true);
		return () => {
			standing.splice(standing.indexOf(self), 1);
			window.removeEventListener("pointerdown", onDown);
			window.removeEventListener("focusin", onDown);
			window.removeEventListener("keydown", onKey, true);
		};
	}, [open]);
	return { open, setOpen, box };
}
