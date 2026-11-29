import type { IconName } from "./descriptors.ts";
import type { Tone } from "./tokens.ts";

export const GLYPHS: Record<Tone, IconName> = {
	active: "Info",
	running: "Info",
	waiting: "Clock",
	idle: "Info",
	done: "CircleCheck",
	attention: "TriangleAlert",
	failed: "CircleAlert",
};

export const TOAST_GLYPHS: Record<Tone, IconName> = {
	...GLYPHS,
	failed: "CircleX",
};
