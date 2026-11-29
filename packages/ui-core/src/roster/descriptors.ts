import type { IconName } from "../icon-name.ts";
import type { ChipFamily, Tone } from "../tokens.ts";

interface ActBase {
	onAct: () => unknown;
}

export interface Act extends ActBase {
	label: string;
	icon?: IconName;
	blocked?: string;
	destructive?: boolean;
	quiet?: boolean;
	confirm?: Decision;
	done?: string;
	to?: string;
}

export interface LinkAct {
	label: string;
	icon?: IconName;
	href: Route;
	blocked?: string;
}

export type IconAct = Act & { icon: IconName };

export type IconLinkAct = LinkAct & { icon: IconName };

export type Run =
	| string
	| { quoted: string }
	| { code: string }
	| { strong: string };

export type Runs = readonly Run[];

export interface StatusMark {
	tone: Tone;
	label?: string;
}

export interface ChipMark {
	family: ChipFamily;
	label: string;
}

export type ToolbarFilter<V extends string | null = string> =
	| OptionPick<V>
	| (MultiPick<V> & { several: true });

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
	href: string;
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
	options: readonly Option<V>[] | readonly OptionGroup<V>[];
	act?: IconAct | IconLinkAct;
}

export interface OptionPick<V extends string | null = string>
	extends PickBase<V> {
	several?: false;
	label: string;
	value?: NoInfer<V>;
	onChange: (value: NoInfer<V>) => unknown;
}

export interface MultiPick<V extends string | null = string>
	extends PickBase<V> {
	several?: true;
	label: string;
	value: readonly NoInfer<V>[];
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
	value: string;
	label: string;
	blocked: string;
}

export interface Decision {
	title: string;
	sentence: string;
	cancel?: string;
	confirmName?: ConfirmName;
}

export interface Confirmation extends Decision {
	act: Act;
}

export type MenuEntry = Act | LinkAct;

export interface RouteRegistry {}
export type Route = RouteRegistry extends { route: infer R extends string }
	? R
	: string;

export interface PickedFile {
	name: string;
	size: number;
	type: string;
	blob: () => Promise<Blob>;
	src?: string;
}

export type Picked<Q = unknown> =
	| { ids: string[] }
	| { query: Q; except: string[] };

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
	kind: string;
	picked: Picked<Q>;
}

export interface Drop<Q = unknown>
	extends Pick<Act, "label" | "blocked" | "confirm" | "done" | "to"> {
	accepts: string | readonly string[];
	onDrop(drag: Dragged<Q>): unknown;
}

export interface Moved {
	index: number;
	after: string | null;
	before: string | null;
}

export interface Reorder {
	onMove: (id: string, to: Moved) => unknown;
	done?: string;
}
