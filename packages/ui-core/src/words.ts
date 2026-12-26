export const WORD_KEYS = [
	"back",
	"retry",
	"copyFailed",
	"missing",
	"readFailed",
	"actFailed",
	"actUnsent",
	"actUnknown",
	"actChanged",
	"actHeld",
	"check",
	"actApplied",
	"actDecision",
	"notFound",
	"nowhere",
	"discard",
] as const;
export type WordKey = (typeof WORD_KEYS)[number];

export type Words = Record<WordKey, string>;

export const ENGLISH: Words = {
	back: "Back",
	retry: "Try again",
	copyFailed: "Couldn't copy",
	missing: "Couldn't find this.",
	readFailed: "This didn't load.",
	actFailed: "That didn't go through.",
	actUnsent: "This was not sent. The server cannot be reached.",
	actUnknown: "This may have gone through. Check before trying again.",
	actChanged: "This changed before it ran, so nothing was done.",
	actHeld:
		"An earlier change may have gone through. This waits until that is known.",
	check: "Check",
	actApplied: "Done, but the result couldn't be shown. Refresh to see it.",
	actDecision: "This needs a decision before it can go ahead.",
	notFound: "Not found",
	nowhere: "Nothing is at this address.",
	discard: "Discard",
};
