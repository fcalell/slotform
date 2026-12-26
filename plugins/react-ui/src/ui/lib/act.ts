import type {
	ActText,
	IconLinkAct,
	IconName,
	Keyed,
	LinkAct,
	Sent,
} from "@slotform/ui-core/descriptors";
import {
	type Acting,
	createActs,
	type Registered,
	useActs,
} from "@slotform/ui-core/react/acts";
import type { Query } from "@slotform/ui-core/read";
import type { ReactElement } from "react";
import { navigate } from "./navigate.ts";
import { dismiss, toast } from "./toast.ts";

/** What pressing an act does: one of a callback, a mutation it sends or a sheet it opens. */
export type Pressing =
	| {
			/** Runs the act; a promise it returns holds the act pending until it settles. Its rejection reads as its outcome, and Retry is offered only where the one mutation it sent as it was called did not run. */
			onAct: () => unknown;
			send?: never;
			sheet?: never;
	  }
	| {
			/** The mutation it sends, `sent(api.x.y.mutation(), input)`: a refusal, a lost reply and a result it could not show read differently, Retry is offered only where the outcome proves nothing applied, and it waits for the writes sent before it. */
			send: Sent;
			onAct?: never;
			sheet?: never;
	  }
	| {
			/** The sheet a press opens: a component that renders `ActSheet` (`sheet: <InviteSheet organizationId={id} />`), holding its own state and calling its own reads. */
			sheet: ReactElement;
			onAct?: never;
			send?: never;
	  }
	| {
			/** The mutation the press sends, once, as it opens `sheet`. */
			send: Sent;
			/** The sheet over that send, handed its answer as a read: a code minted by the press, drawn as it comes. */
			sheet: (sent: Query<never>) => ReactElement;
			onAct?: never;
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
/** What a menu holds: acts that run and links that go, each keyed in its menu. */
export type MenuEntry = Keyed<Act | LinkAct>;
/** An act or a link in a bar, with its identity. */
export type BarAct = Keyed<Act | LinkAct>;
/** An icon act or icon link in a Pane's bar, with its identity. */
export type PaneAct = Keyed<IconAct | IconLinkAct>;

type Wiring = Pick<
	ActText,
	"confirm" | "done" | "to" | "close" | "urgent" | "subject"
>;

/** An act's wiring and the one thing pressing it does, as a host hands it to the control that draws the act. */
export function wiringOf(act: Wiring & Pressing): Wiring & Pressing {
	const wiring = {
		confirm: act.confirm,
		done: act.done,
		to: act.to,
		close: act.close,
		urgent: act.urgent,
		subject: act.subject,
	};
	if (act.send && act.sheet)
		return { ...wiring, send: act.send, sheet: act.sheet };
	if (act.send) return { ...wiring, send: act.send };
	if (act.sheet) return { ...wiring, sheet: act.sheet };
	return { ...wiring, onAct: act.onAct };
}

export const { useAct, useHeldDraft } = createActs({
	toast,
	dismiss,
	open: navigate,
});

/** The owner of one act, which its control presses: `press(true)`. A function answers the act for what the press is given. */
export function useOneAct(
	where: "line" | "toast",
	act: Registered | undefined,
): Acting<true> {
	const acting = useAct<true>(where);
	useActs(acting, new Map(act === undefined ? [] : [[true, act] as const]));
	return acting;
}
