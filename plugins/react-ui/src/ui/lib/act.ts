import type { Act } from "@slotform/ui-core/descriptors";
import {
	type Acting,
	createActs,
	type Registered,
	useActs,
} from "@slotform/ui-core/react/acts";
import { navigate } from "./navigate.ts";
import { dismiss, toast } from "./toast.ts";

export type { Act };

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
