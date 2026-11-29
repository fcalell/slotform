import type {
	Act,
	Fact,
	LinkAct,
	Route,
	RowLeading,
	Run,
	Runs,
} from "./descriptors.ts";
import type { RosterEntry } from "./shared.ts";
import { ANSWER, build, matrix } from "./shared.ts";

export const threadEntry: RosterEntry = {
	props: [
		"message",
		"items",
		"composer",
		"sheet",
		"replying",
		"reply",
		"empty",
	],
	draws: [
		"THREAD",
		"THREAD_COLUMN",
		"FOOT_DOCKED",
		"THREAD_LATEST",
		"STREAM_LATEST",
		"BLOCK_IN",
		"CHIP.family.neutral",
		"CHIP_LABEL.family.neutral",
		"IMAGE.fit.thumb",
		"IMAGE_PICTURE.fit.thumb",
		"MESSAGE_ATTACHMENTS",
		"ICON.fit.meta",
		"LINE_BOX.role.body",
		"LINE_BOX.role.meta",
		"MESSAGE",
		"MESSAGE_BUBBLE",
		"MESSAGE_HEAD",
		"MESSAGE_LINE",
		"MESSAGE_OPEN",
		"MESSAGE_ENTRY",
		"CARD",
		"MESSAGE_CODE",
		"MESSAGE_FOLD",
		"PAINT.kind.glyphs",
		"SCRAMBLE",
		"TEXT.role.body",
		"TEXT.role.meta",
		"TEXT.role.code",
		"TEXT_STRONG.role.body",
		"CHEVRON",
		"STREAM_IN",
		"BUTTON.act.primary",
		"BUTTON.act.secondary",
		"BUTTON_LABEL.act.primary",
		"BUTTON_LABEL.act.secondary",
		"CHIP.trailing.remove",
		"REMOVE_HIT",
		"FIELD.state.rest",
		"FIELD.trailing.none",
		"FIELD_VALUE.kind.text",
		"ICON.fit.control",
		"IMAGE_REMOVE",
		"IMAGE_REMOVE_DISC",
		"MESSAGE_ATTACH_REGION",
		"MESSAGE_INPUT",
		"MESSAGE_INPUT_BOX",
		"MESSAGE_INPUT_CHIPS",
		"MESSAGE_INPUT_FIELD_CHIPS",
		"MESSAGE_INPUT_FIELD_VALUE",
		"MESSAGE_INPUT_FOOT",
		"MESSAGE_INPUT_ROW",
		"MESSAGE_INPUT_TEXT",
		"MESSAGE_INPUT_VALUE",
		"MESSAGE_NOTICE",
		"MESSAGE_NOTICE_TEXT",
		"SPINNER",
		"SPINNER_ARC",
		"SPINNER_TRACK",
		"FLOW_IN",
	],
	states: [
		"rest",
		"loading",
		"empty",
		"error",
		"streaming",
		"hover",
		"focus",
		"active",
		"disabled",
	],
	motion: ["stream", "answer", "toggle", "block", "wait", "give", "flow"],
	owns: {
		colors: [
			"raised",
			"edge",
			"edge-raised",
			"ink-meta",
			"fill-neutral",
			"ink-body",
			"surface",
			"skeleton",
			"wash-hover",
			"ring",
			"wash-press",
			"chip-",
			"act-accent",
			"on-act-accent",
			"fill-disabled",
			"ink-disabled",
			"edge-hover",
			"chip-neutral-soft",
			"chip-neutral-ink",
		],
		radii: ["control", "card", "chip", "full"],
		spacing: ["section", "page", "gap", "pad"],
		sizes: [
			"icon-meta",
			"measure",
			"row",
			"target",
			"figures",
			"measure-short",
			"line-body",
			"control",
			"hairline",
			"icon-control",
			"icon",
		],
		elevation: ["float"],
		roles: ["meta", "body", "code", "caption"],
	},
};

export interface Attachment {
	id: string;
	name: string;
	src?: string;
}

export interface Notice {
	sentence: string;
	act?: Act | LinkAct;
}

export type MessageDetail =
	| {
			row: {
				leading?: RowLeading;
				title: Run;
				facts?: readonly Fact[];
				line?: Run | Runs;
				href?: Route;
				onOpen?: () => void;
			};
			code?: never;
			fold?: never;
	  }
	| { code: string; row?: never; fold?: never }
	| { fold: string; row?: never; code?: never };

export type Message = {
	body: string;
	at?: string;
} & (
	| {
			author: "you" | "other";
			name?: string;
			attachments?: readonly Attachment[];
			from?: Runs;
			streaming?: boolean;
			onOpen?: never;
			detail?: never;
	  }
	| {
			author: "system";
			onOpen?: () => void;
			detail?: MessageDetail;
			name?: never;
			streaming?: never;
			attachments?: never;
			from?: never;
	  }
);

export const MESSAGE = matrix({
	base: "",
	variants: {
		author: {
			you: "gap-gap",
			other: "gap-gap",
			system: "min-h-target",
		},
	},
});

export const message = build(MESSAGE);

export const MESSAGE_BUBBLE = "rounded-card bg-fill-neutral px-pad py-gap";
export const MESSAGE_HEAD = "gap-gap";
export const MESSAGE_LINE = "gap-x-gap";
export const MESSAGE_OPEN = `gap-gap rounded-control px-gap min-h-target text-ink-meta ${ANSWER}`;
export const MESSAGE_ATTACHMENTS = "gap-gap";
export const MESSAGE_ENTRY = "gap-gap";
export const MESSAGE_CODE = "px-gap text-ink-meta";
export const MESSAGE_FOLD = "px-gap";
export const MESSAGE_INPUT = "gap-gap";
export const MESSAGE_INPUT_BOX =
	"rounded-card border border-edge bg-surface p-gap";
export const MESSAGE_INPUT_CHIPS = "px-gap pt-gap";
export const MESSAGE_INPUT_TEXT = "px-gap";
export const MESSAGE_INPUT_VALUE =
	"py-gap max-h-[calc(8*var(--spacing-line-body)+2*var(--spacing-gap))]";
export const MESSAGE_INPUT_FOOT = "gap-gap";
export const MESSAGE_INPUT_ROW = "gap-gap";
export const MESSAGE_INPUT_FIELD_CHIPS = "pt-gap";
export const MESSAGE_INPUT_FIELD_VALUE =
	"-my-hairline py-[calc((var(--spacing-control)-var(--spacing-line-body))/2)]";
export const MESSAGE_NOTICE =
	"gap-gap pl-pad pr-gap border-x border-transparent";
export const MESSAGE_NOTICE_TEXT = "px-pad border-x border-transparent";
export const MESSAGE_ATTACH_REGION = "w-control";

export const THREAD = "gap-section";

export const THREAD_LATEST = "mb-gap rounded-control bg-raised shadow-float";

export const IMAGE_REMOVE = "m-gap min-h-target min-w-target rounded-full";
export const IMAGE_REMOVE_DISC = "p-gap border border-edge bg-raised";

export const STREAM_IN =
	"animate-[stream-in_var(--transition-duration-base)_var(--ease-out)_both]";
export const STREAM_LATEST =
	"transition-[opacity,translate] duration-fast ease-out starting:opacity-0 starting:translate-y-gap data-[leaving]:ease-in data-[leaving]:opacity-0 data-[leaving]:translate-y-gap";
