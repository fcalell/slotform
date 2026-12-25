import { useEffect, useRef, useState } from "react";

export function usePopover() {
	const [open, setOpen] = useState(false);
	const box = useRef<HTMLSpanElement>(null);
	useEffect(() => {
		if (!open) return;
		const onDown = (event: PointerEvent) => {
			if (event.target instanceof Node && !box.current?.contains(event.target))
				setOpen(false);
		};
		const onKey = (event: KeyboardEvent) => {
			if (
				event.key !== "Escape" ||
				box.current?.querySelector(
					"[aria-expanded=true] + * [aria-expanded=true]",
				)
			)
				return;
			event.stopImmediatePropagation();
			setOpen(false);
		};
		window.addEventListener("pointerdown", onDown);
		window.addEventListener("keydown", onKey, true);
		return () => {
			window.removeEventListener("pointerdown", onDown);
			window.removeEventListener("keydown", onKey, true);
		};
	}, [open]);
	return { open, setOpen, box };
}
