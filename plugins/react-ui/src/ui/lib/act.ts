import type {
	ActText,
	IconLinkAct,
	IconName,
	Keyed,
	LinkAct,
	Sent,
} from "@slotform/ui-core/descriptors";
import { createActs } from "@slotform/ui-core/react/acts";
import type { ReactElement } from "react";
import { navigate } from "./navigate.ts";
import { dismiss, toast } from "./toast.ts";

/** What pressing an act does: one of a callback, a mutation it sends or a sheet it opens. */
export type Pressing =
	| {
			/** Runs the act; a promise it returns holds the act pending until it settles. Its rejection reads as its outcome and is never retried. */
			onAct: () => unknown;
			send?: never;
			sheet?: never;
	  }
	| {
			/** The mutation it sends, `sent(api.x.y.mutation(), input)`: a refusal, a lost reply and a result it could not show read differently, and Retry is offered only where repeating is safe. */
			send: Sent;
			onAct?: never;
			sheet?: never;
	  }
	| {
			/** The sheet a press opens: a component that renders `ActSheet` (`sheet: <InviteSheet organizationId={id} />`), holding its own state and calling its own reads. */
			sheet: ReactElement;
			onAct?: never;
			send?: never;
	  };

/** An act as the platform draws it: its words and how it is decided, and what pressing it does. */
export type Act = ActText & Pressing;
/** A descriptor's acts as the platform draws them: each act (one, or a list of them) widened with the `sheet` it may open. */
export type Sheeted<T> = T extends readonly (infer E)[]
	? readonly Sheeted<E>[]
	: T extends { onAct: unknown } | { send: unknown }
		? Omit<T, "onAct" | "send"> & Pressing
		: T;
/** An act of a region that requires its glyph. */
export type IconAct = Act & { icon: IconName };
/** What a menu holds: acts that run and links that go. */
export type MenuEntry = Act | LinkAct;
/** An act or a link in a bar, with its identity. */
export type BarAct = Keyed<Act | LinkAct>;
/** An icon act or icon link in a Pane's bar, with its identity. */
export type PaneAct = Keyed<IconAct | IconLinkAct>;

type Wiring = Pick<ActText, "confirm" | "done" | "to" | "close">;

/** An act's wiring and the one thing pressing it does, as a host hands it to the control that draws the act. */
export function wiringOf(act: Wiring & Pressing): Wiring & Pressing {
	const wiring = {
		confirm: act.confirm,
		done: act.done,
		to: act.to,
		close: act.close,
	};
	if (act.send) return { ...wiring, send: act.send };
	if (act.sheet) return { ...wiring, sheet: act.sheet };
	return { ...wiring, onAct: act.onAct };
}

export const { useAct, useHeldDraft } = createActs({
	toast,
	dismiss,
	open: navigate,
});
