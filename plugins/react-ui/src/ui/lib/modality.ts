import { useEffect } from "react";

let mounted = 0;
let remove: (() => void) | undefined;

const MODIFIERS = new Set(["Shift", "Control", "Alt", "Meta"]);
const LEAVES_FIELD = new Set(["Tab", "Escape"]);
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

function typesInto(target: EventTarget | null): boolean {
	if (target instanceof HTMLTextAreaElement) return true;
	if (target instanceof HTMLInputElement) return !UNTYPED.has(target.type);
	return target instanceof HTMLElement && target.isContentEditable;
}

function moves(event: KeyboardEvent): boolean {
	if (event.metaKey || event.ctrlKey || event.altKey) return false;
	if (MODIFIERS.has(event.key)) return false;
	return !typesInto(event.target) || LEAVES_FIELD.has(event.key);
}

function install(): () => void {
	const root = document.documentElement;
	const pointer = () => {
		root.dataset.modality = "pointer";
	};
	const keyboard = (event: KeyboardEvent) => {
		if (moves(event)) root.dataset.modality = "keyboard";
	};
	document.addEventListener("pointerdown", pointer, true);
	document.addEventListener("keydown", keyboard, true);
	return () => {
		document.removeEventListener("pointerdown", pointer, true);
		document.removeEventListener("keydown", keyboard, true);
	};
}

export function keyed(): boolean {
	return document.documentElement.dataset.modality === "keyboard";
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
	"not-has-[button:focus-visible]:in-data-[modality=keyboard]:has-focus-visible:outline-2 not-has-[button:focus-visible]:in-data-[modality=keyboard]:has-focus-visible:outline-offset-(--focus-ring-edge-offset) not-has-[button:focus-visible]:in-data-[modality=keyboard]:has-focus-visible:outline-ring";
