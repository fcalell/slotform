import { createLeave, type Leave } from "@slotform/ui-core/leave";
import { askDiscard } from "@slotform/ui-core/react/confirm";
import { useWords } from "@slotform/ui-core/react/words";
import { useEffect, useState } from "react";
import { blockLeave } from "./navigate.ts";

export function useLeaving(leave: Leave): (onLeave: () => void) => void {
	const words = useWords();
	return (onLeave) => {
		if (!leave.asks()) return onLeave();
		void leave
			.attempt(() => askDiscard(words))
			.then((discard) => {
				if (!discard) return;
				leave.edit(false);
				onLeave();
			});
	};
}

/** Asks a sheet's "Discard your edit?" before a change of its subject that would drop the task its page holds `edited`, such as choosing another step under an inspector: what it answers takes that change, run at once while nothing stands edited and only on Discard otherwise. */
export function useDiscard(edited: boolean): (onDiscard: () => void) => void {
	const [leave] = useState(createLeave);
	useEffect(() => leave.edit(edited), [leave, edited]);
	return useLeaving(leave);
}

export function useLeaveGuard(leave: Leave, guarded: boolean): void {
	const words = useWords();
	useEffect(() => {
		if (!guarded) return;
		return blockLeave(leave, () => askDiscard(words));
	}, [leave, guarded, words]);
}
