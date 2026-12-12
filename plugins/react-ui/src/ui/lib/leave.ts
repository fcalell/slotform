import type { Leave } from "@slotform/ui-core/leave";
import { askDiscard } from "@slotform/ui-core/react/confirm";
import { useWords } from "@slotform/ui-core/react/words";
import { useEffect } from "react";
import { blockLeave } from "./navigate.ts";

export function useLeaving(leave: Leave, onLeave: () => void): () => void {
	const words = useWords();
	return () => {
		if (!leave.asks()) return onLeave();
		void leave
			.attempt(() => askDiscard(words))
			.then((discard) => {
				if (discard) onLeave();
			});
	};
}

export function useLeaveGuard(leave: Leave, guarded: boolean): void {
	const words = useWords();
	useEffect(() => {
		if (!guarded) return;
		return blockLeave(leave, () => askDiscard(words));
	}, [leave, guarded, words]);
}
