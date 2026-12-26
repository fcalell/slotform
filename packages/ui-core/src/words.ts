export const WORD_KEYS = [
	"done",
	"back",
	"more",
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
	"confirmUnshown",
	"choose",
	"off",
	"on",
	"notFound",
	"nowhere",
	"discardEdit",
	"keepEditing",
	"discard",
	"editUnsaved",
	"none",
	"badFormat",
	"wholeNumber",
] as const;
export type WordKey = (typeof WORD_KEYS)[number];

export const BLANK_WORDS = {
	badLine: ["at"],
	fewestCharacters: ["min"],
	mostCharacters: ["max"],
	leastNumber: ["min"],
	mostNumber: ["max"],
	moreThan: ["min"],
	lessThan: ["max"],
	giveField: ["label"],
	pickField: ["label"],
	checkField: ["label"],
} as const satisfies Record<string, readonly string[]>;
export type BlankWordKey = keyof typeof BLANK_WORDS;
export const BLANK_WORD_KEYS = Object.keys(BLANK_WORDS) as BlankWordKey[];

export type Words = Record<WordKey | BlankWordKey, string>;

export const ENGLISH: Words = {
	done: "Done",
	back: "Back",
	more: "More",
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
	confirmUnshown:
		"This needs a confirmation that can't be shown here, so nothing was done.",
	choose: "Choose",
	off: "Off",
	on: "On",
	notFound: "Not found",
	nowhere: "Nothing is at this address.",
	discardEdit: "Discard your edit?",
	keepEditing: "Keep editing",
	discard: "Discard",
	editUnsaved: "What you changed here is not saved.",
	none: "None",
	badFormat: "This isn't in the form this field takes.",
	wholeNumber: "Use a whole number.",
	badLine: "Line {at} isn't a value this list takes.",
	fewestCharacters: "Use at least {min} characters.",
	mostCharacters: "Use at most {max} characters.",
	leastNumber: "Use {min} or more.",
	mostNumber: "Use {max} or less.",
	moreThan: "Use more than {min}.",
	lessThan: "Use less than {max}.",
	giveField: "Give the {label}.",
	pickField: "Pick the {label}.",
	checkField: "Check the {label}.",
};

export function filled(word: string, values: Record<string, string>): string {
	return word.replace(/\{(\w+)\}/g, (blank, name: string) =>
		Object.hasOwn(values, name) ? (values[name] ?? blank) : blank,
	);
}
