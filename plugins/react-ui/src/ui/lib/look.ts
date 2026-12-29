import type { ColorSchemeValue } from "@ui-sdk/core";
import { useSyncExternalStore } from "react";
import { readSaved, savedChoice } from "./saved.ts";
import { ACCENT, colorScheme, hue } from "./theme.ts";

/** Light, dark, or what the system of the device says. */
export type Mode = ColorSchemeValue;

/** The look that the person chose on this device. */
export interface Look {
	mode: Mode;
	/** The hue of the accent, in degrees. */
	accent: number;
	onMode: (mode: Mode) => void;
	onAccent: (accent: number) => void;
}

declare const __SLOTFORM_DEFAULT_MODE__: Mode;
declare const __SLOTFORM_DEFAULT_ACCENT__: number;

const root =
	typeof document === "undefined" ? undefined : document.documentElement;
const fallback = root?.dataset.defaultMode;
const scheme = colorScheme(
	fallback === "dark" || fallback === "light" ? fallback : undefined,
);
const accentChoice = savedChoice(ACCENT);

const savedAccent = () => readSaved(accentChoice.get(), hue);

if (root && !Object.hasOwn(window, "sealed")) {
	const applyMode = () =>
		root.classList.toggle("dark", scheme.get().resolved === "dark");
	const applyAccent = () => {
		const accent = savedAccent();
		if (accent === undefined) root.style.removeProperty("--accent");
		else root.style.setProperty("--accent", String(accent));
	};
	scheme.subscribe(applyMode);
	accentChoice.subscribe(applyAccent);
	applyMode();
	applyAccent();
}

function onAccent(accent: number): void {
	if (hue.safeParse(accent).success) accentChoice.set(String(accent));
}

const modeNow = () => scheme.get().value;
const accentNow = () =>
	savedAccent() ??
	Number(
		getComputedStyle(document.documentElement).getPropertyValue("--accent"),
	);

/** Reads and changes the look of the app on this device. The page starts with it the next time. */
export function useLook(): Look {
	const mode = useSyncExternalStore(
		scheme.subscribe,
		modeNow,
		() => __SLOTFORM_DEFAULT_MODE__,
	);
	const accent = useSyncExternalStore(
		accentChoice.subscribe,
		accentNow,
		() => __SLOTFORM_DEFAULT_ACCENT__,
	);
	return { mode, accent, onMode: scheme.set, onAccent };
}
