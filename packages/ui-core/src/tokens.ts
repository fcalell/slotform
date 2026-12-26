export const TONES = [
	"active",
	"running",
	"waiting",
	"done",
	"attention",
	"failed",
	"idle",
] as const;
export type Tone = (typeof TONES)[number];

export type ChipFamily =
	"red" | "amber" | "green" | "teal" | "violet" | "pink" | "neutral";

/** How long a notice stays, in milliseconds. */
export const TOAST_MS = 8000;
