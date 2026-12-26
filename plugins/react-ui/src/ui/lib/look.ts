import { useSyncExternalStore } from "react";
import { saveChoice, savedChoice, subscribeSaved } from "./saved.ts";

const DARK = "(prefers-color-scheme: dark)";
const MODES = ["system", "light", "dark"] as const;

/** Light, dark, or what the system of the device says. */
export type Mode = (typeof MODES)[number];

/** The look that the person chose on this device. */
export interface Look {
	mode: Mode;
	/** The hue of the accent, in degrees. */
	accent: number;
	onMode: (mode: Mode) => void;
	onAccent: (accent: number) => void;
}

const modeNow = (): Mode =>
	MODES.find((mode) => mode === savedChoice("theme")) ?? "system";

const accentNow = (): number => {
	const saved = Number.parseFloat(savedChoice("accent") ?? "");
	return Number.isFinite(saved)
		? saved
		: Number.parseFloat(
				getComputedStyle(document.documentElement).getPropertyValue("--accent"),
			);
};

function onMode(mode: Mode): void {
	saveChoice("theme", mode);
	document.documentElement.classList.toggle(
		"dark",
		mode === "dark" || (mode === "system" && matchMedia(DARK).matches),
	);
}

function onAccent(accent: number): void {
	saveChoice("accent", String(accent));
	document.documentElement.style.setProperty("--accent", String(accent));
}

/** Reads and changes the look of the app on this device. The page starts with it the next time. */
export function useLook(): Look {
	const mode = useSyncExternalStore(subscribeSaved, modeNow);
	const accent = useSyncExternalStore(subscribeSaved, accentNow);
	return { mode, accent, onMode, onAccent };
}
