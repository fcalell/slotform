import { createStore } from "@slotform/ui-core/store";
import { useId, useLayoutEffect, useSyncExternalStore } from "react";
import { useHeld } from "./act.ts";

const pressed = createStore<readonly { name: string; id: string }[]>([]);

export function useChoice(
	name: string,
	chosen: boolean,
	several: boolean,
): [now: boolean, choose: (save: () => unknown) => void] {
	const id = useId();
	const [now, hold] = useHeld(chosen);
	const held = !several && now !== chosen;
	useLayoutEffect(() => {
		if (!held) return;
		pressed.set([...pressed.get(), { name, id }]);
		return () => pressed.set(pressed.get().filter((one) => one.id !== id));
	}, [held, name, id]);
	const taken = () =>
		several
			? undefined
			: pressed.get().findLast((one) => one.name === name)?.id;
	const other = useSyncExternalStore(pressed.subscribe, taken, taken);
	return [
		other === undefined ? now : other === id,
		(save) => hold(several ? !now : true, save),
	];
}
