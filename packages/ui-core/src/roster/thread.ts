import { cva } from "class-variance-authority";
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
import { ANSWER, matrix } from "./shared.ts";

export const threadEntry: RosterEntry = {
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

const MESSAGE = matrix({
	base: "",
	variants: {
		author: {
			you: "gap-gap",
			other: "gap-gap",
			system: "min-h-target",
		},
	},
});
export const message = cva(MESSAGE.base, MESSAGE);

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

export const THREAD_COLUMN = "w-full max-w-reading self-center";
