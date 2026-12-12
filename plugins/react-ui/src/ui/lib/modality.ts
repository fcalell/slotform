import { useEffect } from "react";

let mounted = 0;
let remove: (() => void) | undefined;

const KEEPS_MODE = new Set(["Shift", "Control", "Alt", "Meta", "Escape"]);
const UNTYPED = new Set([
	"checkbox",
	"radio",
	"range",
	"color",
	"file",
	"image",
	"button",
	"submit",
	"reset",
]);

export function typesInto(target: EventTarget | null): boolean {
	if (target instanceof HTMLTextAreaElement) return true;
	if (target instanceof HTMLInputElement) return !UNTYPED.has(target.type);
	return target instanceof HTMLElement && target.isContentEditable;
}

const WALKS_LIST = new Set(["ArrowUp", "ArrowDown"]);

function walksList(event: KeyboardEvent): boolean {
	return (
		WALKS_LIST.has(event.key) &&
		event.target instanceof HTMLElement &&
		event.target.role === "combobox"
	);
}

function moves(event: KeyboardEvent): boolean {
	if (event.metaKey || event.ctrlKey || event.altKey) return false;
	if (KEEPS_MODE.has(event.key)) return false;
	return !typesInto(event.target) || event.key === "Tab" || walksList(event);
}

function install(): () => void {
	const root = document.documentElement;
	const pointer = () => {
		root.dataset.modality = "pointer";
	};
	const keyboard = (event: KeyboardEvent) => {
		if (moves(event)) root.dataset.modality = "keyboard";
	};
	const release = (event: KeyboardEvent) => {
		if (event.key !== "Escape" || event.defaultPrevented || event.isComposing)
			return;
		pointer();
		const focused = document.activeElement;
		if (focused instanceof HTMLElement && focused !== document.body)
			focused.blur();
	};
	document.addEventListener("pointerdown", pointer, true);
	document.addEventListener("keydown", keyboard, true);
	window.addEventListener("keydown", release);
	return () => {
		document.removeEventListener("pointerdown", pointer, true);
		document.removeEventListener("keydown", keyboard, true);
		window.removeEventListener("keydown", release);
	};
}

export function useModality() {
	useEffect(() => {
		if (mounted++ === 0) remove = install();
		return () => {
			if (--mounted === 0) {
				remove?.();
				remove = undefined;
			}
		};
	}, []);
}

export const BOX_FOCUS =
	"not-has-[button:focus-visible]:has-focus-visible:focus-ring focus-ring-inside";
