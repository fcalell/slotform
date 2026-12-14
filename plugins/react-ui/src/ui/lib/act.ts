import type {
	Act as ActData,
	IconName,
	LinkAct,
} from "@slotform/ui-core/descriptors";
import { createActs } from "@slotform/ui-core/react/acts";
import type { ReactElement } from "react";
import { navigate } from "./navigate.ts";
import { toast } from "./toast.ts";

type Pressed<F> =
	| {
			/** Runs the act; a promise it returns holds the act pending until it settles. */
			onAct: F;
			sheet?: never;
	  }
	| {
			/** The sheet a press opens, in place of running `onAct`: a component that renders `ActSheet` (`sheet: <InviteSheet organizationId={id} />`), holding its own state and calling its own reads. */
			sheet: ReactElement;
			onAct?: never;
	  };

/** An act as the platform draws it: the ui-core act with its `onAct` or the `sheet` it opens. */
export type Act = Omit<ActData, "onAct"> & Pressed<ActData["onAct"]>;
/** A descriptor's acts as the platform draws them: each act (one, or a list of them) widened with the `sheet` it may open. */
export type Sheeted<T> = T extends readonly (infer E)[]
	? readonly Sheeted<E>[]
	: T extends { onAct: infer F }
		? Omit<T, "onAct"> & Pressed<F>
		: T;
/** An act of a region that requires its glyph. */
export type IconAct = Act & { icon: IconName };
/** What a menu holds: acts that run and links that go. */
export type MenuEntry = Act | LinkAct;

type Wiring = Pick<Act, "confirm" | "done" | "to" | "close" | "sheet">;

/** An act's wiring, as a host hands it to the control that draws the act. */
export function wiringOf(act: Wiring): Wiring {
	return {
		confirm: act.confirm,
		done: act.done,
		to: act.to,
		close: act.close,
		sheet: act.sheet,
	};
}

export const { useAct, useHeldDraft } = createActs({ toast, open: navigate });
