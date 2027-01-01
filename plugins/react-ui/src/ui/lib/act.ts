import type { Act } from "@slotform/ui-core/descriptors";
import {
	type Acting,
	createActs,
	type Registered,
	useActs,
} from "@slotform/ui-core/react/acts";
import { use } from "react";
import { Routing } from "./links.ts";
import { dismiss, toast } from "./toast.ts";

export type { Act };

const acts = createActs({
	toast,
	dismiss,
	open: (href) => location.assign(href),
});

/** Hold a set of keyed acts and follow successful destinations in this router. */
export function useAct<K = true>(where: "line" | "toast"): Acting<K> {
	const bound = use(Routing) ?? acts;
	return bound.useAct<K>(where);
}

/** Call `change(id, save)` to hold a choice until its save settles, independently by ID for multiple selection. */
export const useHeldSet = acts.useHeldSet;

/** What a control that saves at once shows, and how it saves. `hold(next, save)` calls `save` and shows `next` while a promise that `save` returns is open. If the promise fails, the control goes back to `value` and a notice says so. Where `save` returns no promise the control shows `value` alone. */
export function useHeld<T>(
	value: T,
): readonly [now: T, hold: (next: T, save: () => unknown) => void] {
	const draft = acts.useHeldDraft(value);
	return [
		draft.painted ? value : draft.value,
		(next, save) => {
			void draft.change(next, save);
		},
	];
}

/** The owner of one act, which its control presses: `press(true)`. A function answers the act for what the press is given. */
export function useOneAct(
	where: "line" | "toast",
	act: Registered | undefined,
): Acting<true> {
	const acting = useAct<true>(where);
	useActs(acting, new Map(act === undefined ? [] : [[true, act] as const]));
	return acting;
}
