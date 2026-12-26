import type { Mutation } from "./form.ts";
import type { IconName } from "./icon-name.ts";
import type { ChipFamily, Tone } from "./tokens.ts";

export type { IconName, Tone };

/** A typed mutation bound to its input, `sent(api.x.y.mutation(), input)`: the command an act sends in place of a callback, so its holder knows each outcome and whether repeating it is safe. */
export interface Sent {
	readonly mutation: Mutation;
	readonly input: unknown;
}

/** What pressing an act does: a callback for a local effect, or a mutation it sends. */
export type Command =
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
	/** Asked before the act runs, as a decision its holder owns: declined, withdrawn because the act's terms changed or it left, or impossible to show, nothing runs; the last says why. */
	confirm?: Decision;
	/** What a callback act applies to beyond its words, which its confirmation is bound to as a sent act's is to its input: the destination a move goes to (`{ to: "done" }`). A confirmation open while it changes is withdrawn. A chosen bar binds its acts to its `members` itself. */
	subject?: unknown;
	/** Sends ahead of the writes still waiting their turn: an act that stops or cancels one. */
	urgent?: true;
	/** A sentence toasted once the act resolves. */
	done?: string;
	/** The route gone to once the act resolves, after `done`. */
	to?: string;
	/** Closes the sheet the act stands in once the act resolves; outside a sheet it does nothing. */
	close?: true;
}

export type Act = ActText & Command;

/** An act or a link in a collection (a bar, a menu) with its identity: pending work, a confirmation and a failure stay with it when the collection reorders, folds or changes. */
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
	href: Route;
	/** Why the link cannot be followed (a sentence; wraps): it draws inert, with this reason, as a blocked act does. */
	blocked?: string;
	/** The way on a bar stands for, drawn filled where its host draws a principal act (a Pane's bar); emphasis never follows order. */
	primary?: true;
}

export type IconAct = Act & { icon: IconName };

export type Run =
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

export interface ChipMark {
	/** The chip's hue family. */
	family: ChipFamily;
	/** The value (a word; truncates past the short measure). */
	label: string;
}

/** One option of a pick. */
export interface Option<V extends string | null = string> {
	/** What choosing it picks; `null` is the empty choice. */
	value: V;
	/** The option's text (a short phrase; truncates). */
	label: string;
	/** Under the label (a short phrase; truncates). */
	line?: string;
	/** Marks the option with the recommended badge in a list of rows. */
	recommended?: boolean;
	/** The option's start: a glyph, a status's mark or an avatar. */
	leading?: OptionLeading;
	/** A chip after the label. */
	chip?: ChipMark;
	/** Why the option cannot be chosen while it is not in the value (a short phrase; truncates). */
	blocked?: string;
}

/** A run of options, under a group label when it has one. */
export interface OptionGroup<V extends string | null = string> {
	/** The group's heading (a short phrase; truncates); none draws the run with no heading. */
	label?: string;
	/** The options under it. */
	options: readonly Option<V>[];
}

export type RowLeading =
	| {
			icon: IconName;
	  }
	| StatusMark
	| { avatar: { name: string; src?: string } }
	| { mark: IconName; family: ChipFamily; label: string }
	| {
			check: {
				checked: boolean;
				onChange: (checked: boolean) => void;
				blocked?: string;
			};
	  };

export type OptionLeading = Extract<
	RowLeading,
	{ icon: IconName } | { tone: Tone } | { avatar: unknown }
>;

export interface ConfirmName {
	/** The name to type, compared with the typed text and never drawn (text). */
	value: string;
	/** The field's label (a short phrase; wraps). */
	label: string;
	/** Why the act is blocked until the name is typed (a sentence; wraps). */
	blocked: string;
}

export interface Decision {
	/** The sheet's heading (a short phrase; wraps). */
	title: string;
	/** What the decision asks (a sentence; wraps). */
	sentence: string;
	/** The way out's text (a short phrase; truncates); the `cancel` word unless given. */
	cancel?: string;
	/** A name the viewer must type before the act enables (a name the act removes). */
	confirmName?: ConfirmName;
}

export interface Confirmation extends Decision {
	/** The act the decision runs. */
	act: ActText & { onAct: () => unknown };
}

export interface RouteRegistry {}
export type Route = RouteRegistry extends { route: infer R extends string }
	? R
	: string;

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

export type ChangeKind =
	"added" | "changed" | "removed" | "unchanged" | "stale";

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
