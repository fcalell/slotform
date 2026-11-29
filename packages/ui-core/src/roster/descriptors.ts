import type { IconName } from "../icon-name.ts";
import type { ChipFamily, Tone } from "../tokens.ts";

interface ActBase {
	/** Runs the act; a promise it returns holds the act pending until it settles. */
	onAct: () => unknown;
}

export interface Act extends ActBase {
	/** The act's visible text (a short phrase; truncates); the accessible name where only the `icon` draws. */
	label: string;
	/** The glyph a region draws with the label, or alone where it is icon-only. */
	icon?: IconName;
	/** Why the act cannot run (a sentence; wraps): it draws inert, with this reason. */
	blocked?: string;
	/** Marks an act that removes or ends something, drawn in the danger ink or fill. */
	destructive?: boolean;
	/** Words in the meta ink with no hairline (a resend), unless it is its bar's filled act. */
	quiet?: boolean;
	/** Asked before `onAct` runs, as a decision over the page: declined, nothing runs. */
	confirm?: Decision;
	/** A sentence toasted once `onAct` resolves. */
	done?: string;
	/** The route gone to once `onAct` resolves, after `done`. */
	to?: string;
}

export interface LinkAct {
	/** The link's visible text (a short phrase; truncates). */
	label: string;
	/** The glyph a region draws with the label, or alone where it is icon-only. */
	icon?: IconName;
	/** The route it goes to. */
	href: Route;
	/** Why the link cannot be followed (a sentence; wraps): it draws inert, with this reason, as a blocked act does. */
	blocked?: string;
}

export type IconAct = Act & { icon: IconName };

export type IconLinkAct = LinkAct & { icon: IconName };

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

export type ToolbarFilter =
	| OptionPick<string | null>
	| (MultiPick<string> & { several: true });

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

/** Options under a group label. */
export interface OptionGroup<V extends string | null = string> {
	/** The group's heading (a short phrase; truncates). */
	label: string;
	/** The options under it. */
	options: Option<V>[];
}

export interface LinkSegment {
	/** The route the tab opens. */
	href: string;
	/** The tab's text (a short phrase). */
	label: string;
	value?: never;
}

export type RowLeading =
	| {
			icon: IconName;
	  }
	| StatusMark
	| { avatar: { name: string; src?: string } }
	| { mark: string; family: ChipFamily; label?: string }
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

export type RowMark =
	| { ring: boolean; label: string; words?: false }
	| { flag: IconName; label: string; words?: false };

export type Fact = Run | StatusMark | ChipMark | { warning: string } | RowMark;

interface PickBase<V extends string | null> {
	placeholder?: string;
	/** The options, flat or under group labels. */
	options: readonly Option<V>[] | readonly OptionGroup<V>[];
	/** The act that makes a new option, ending the list under a hairline: an act that runs, or a link to where it is made. */
	act?: IconAct | IconLinkAct;
}

export interface OptionPick<V extends string | null = string>
	extends PickBase<V> {
	/** Tells it from a pick of several. */
	several?: false;
	/** What is picked, the trigger's name (a short phrase; read aloud, never drawn on the trigger). */
	label: string;
	/** The chosen option's value; absent, nothing is chosen. */
	value?: NoInfer<V>;
	/** Hears the chosen value; a promise it returns holds the pick while it pends. */
	onChange: (value: NoInfer<V>) => unknown;
}

export interface MultiPick<V extends string | null = string>
	extends PickBase<V> {
	/** Tells it from a pick of one, so an inline `onChange` reads its value's type from the entry it stands in. */
	several?: true;
	/** What is picked, the trigger's name (a short phrase; read aloud). */
	label: string;
	/** The chosen options' values; `[]` while none is. */
	value: readonly NoInfer<V>[];
	/** Hears the chosen values; a promise it returns holds the picks while it pends. */
	onChange: (value: NoInfer<V>[]) => unknown;
}

export type RowTrailing =
	| { age: string; beside?: string }
	| { count: number }
	| { value: string };

export type RowTitle =
	| Run
	| Runs
	| { code: string; copy: true }
	| { absent: string }
	| StatusMark;

export interface FieldControl<V> {
	readonly value: V;
	onChange: (value: V) => unknown;
	onCommit?: (value: V) => unknown;
}

export interface FieldBinding<V> extends FieldControl<V> {
	readonly error: Run | Runs | undefined;
}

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
	act: Act;
}

export type MenuEntry = Act | LinkAct;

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

export type Picked<Q = unknown> =
	| {
			/** The ids ticked. */
			ids: string[];
	  }
	| {
			/** The read's query, whose every row is picked. */
			query: Q;
			/** The ids unticked. */
			except: string[];
	  };

export type ChangeKind =
	| "added"
	| "changed"
	| "removed"
	| "unchanged"
	| "stale";

export interface Peaks {
	values: ArrayLike<number>;
	paired?: boolean;
}

export interface Dragged<Q = unknown> {
	/** The kind the drops accept it by. */
	kind: string;
	/** The rows dragged. */
	picked: Picked<Q>;
}

export interface Drop<Q = unknown>
	extends Pick<Act, "label" | "blocked" | "confirm" | "done" | "to"> {
	/** The drag kinds it takes. */
	accepts: string | readonly string[];
	/** Hears the drag dropped on it; a promise it returns holds the drop while it pends. */
	onDrop(drag: Dragged<Q>): unknown;
}

export interface Moved {
	/** The row's index in the order the move makes. */
	index: number;
	/** The id of the row before it; `null` at the start. */
	after: string | null;
	/** The id of the row after it; `null` at the end. */
	before: string | null;
}

export interface Reorder {
	/** Hears the id of the row the viewer moved and where it lands. */
	onMove: (id: string, to: Moved) => unknown;
	/** A sentence toasted once `onMove` resolves. */
	done?: string;
}
