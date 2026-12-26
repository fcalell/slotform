import type { Mutation } from "./form.ts";
import type { IconName } from "./icon-name.ts";
import type { Tone } from "./tokens.ts";

export type { IconName, Tone };

/** A typed mutation bound to its input, `sent(api.x.y.mutation(), input)`: the command an act sends in place of a callback, so its holder knows each outcome and whether repeating it is safe. */
export interface Sent {
	readonly mutation: Mutation;
	readonly input: unknown;
}

type Command =
	| {
			/** Runs the act; a promise it returns holds the act pending until it settles. A rejection reads as its outcome, and Retry is offered only where the one mutation it sent as it was called did not run. */
			onAct: () => unknown;
			send?: never;
	  }
	| {
			/** The mutation the act sends: a refusal, a lost reply and a result it could not show each read differently, and Retry is offered only where repeating is safe. */
			send: Sent;
			onAct?: never;
	  };

/** What an act says and how it is decided, whatever it does. */
export interface ActText {
	/** The act's visible text (a short phrase; truncates); the accessible name where only the `icon` draws. */
	label: string;
	/** The glyph a region draws with the label, or alone where it is icon-only. */
	icon?: IconName;
	/** Why the act cannot run (a sentence; wraps): it draws inert, with this reason. */
	blocked?: string;
	/** Marks an act that removes or ends something, drawn in the danger ink or fill. */
	destructive?: boolean;
	/** The decision's principal act, drawn filled: at most one in a bar, and a form's submit. Emphasis never follows order. */
	primary?: true;
	/** Words in the meta ink with no hairline (a resend). */
	quiet?: boolean;
	/** What a callback act applies to beyond its words: the destination a move goes to (`{ to: "done" }`). A Retry that was offered before it changed runs nothing. */
	subject?: unknown;
	/** Sends ahead of the writes still waiting their turn: an act that stops or cancels one. */
	urgent?: true;
	/** A sentence toasted once the act resolves. */
	done?: string;
	/** The route gone to once the act resolves, after `done`. */
	to?: string;
}

export type Act = ActText & Command;

/** An act or a link in a collection (a bar, a menu) with its identity: pending work and a failure stay with it when the collection reorders, folds or changes. */
export type Keyed<T> = T & {
	/** Stable across renders, reorders and moves into overflow. */
	key: string;
};

export interface LinkAct {
	/** The link's visible text (a short phrase; truncates). */
	label: string;
	/** The glyph a region draws with the label, or alone where it is icon-only. */
	icon?: IconName;
	/** The route it goes to. */
	href: string;
	/** Why the link cannot be followed (a sentence; wraps): it draws inert, with this reason, as a blocked act does. */
	blocked?: string;
	/** The way on a bar stands for, drawn filled where its host draws a principal act (a Pane's bar); emphasis never follows order. */
	primary?: true;
}

export type IconAct = Act & { icon: IconName };

type Run =
	| string
	| {
			/** Words drawn in typographic quotes. */
			quoted: string;
	  }
	| {
			/** A span of code, in the mono. */
			code: string;
	  }
	| {
			/** Words at the strong weight. */
			strong: string;
	  };

export type Runs = readonly Run[];

export interface StatusMark {
	tone: Tone;
	label?: string;
}

export interface PickedFile {
	/** The file's name. */
	name: string;
	/** Its size, in bytes. */
	size: number;
	/** Its MIME type. */
	type: string;
	/** Reads the file's bytes. */
	blob: () => Promise<Blob>;
	/** An address its picture draws from, for an image. */
	src?: string;
}

export interface Peaks {
	values: ArrayLike<number>;
	paired?: boolean;
}

export interface DiffLine {
	/** Whether the line is unchanged, added or removed. */
	kind: "context" | "added" | "removed";
	/** The line's code, without its newline; wraps under itself. */
	text: string;
	/** The line's number in the old text; absent for an added line. */
	before?: number;
	/** The line's number in the new text; absent for a removed line. */
	after?: number;
}

export interface Hunk {
	/** The hunk's header in git's form (`@@ -12,7 +12,9 @@ export function total`); only the function after the ranges is drawn. */
	header?: string;
	/** The hunk's lines in order. */
	lines: DiffLine[];
}

export interface Notice {
	sentence: string;
	act?: Act | LinkAct;
}
