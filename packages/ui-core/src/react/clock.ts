import { useCallback, useSyncExternalStore } from "react";
import { createClock } from "../clock.ts";

const clock = createClock();

export function useClock<T extends string | number>(
	read: (now: number) => T,
	until = Number.POSITIVE_INFINITY,
): T {
	const subscribe = useCallback(
		(hear: () => void) => clock.hold(hear, until),
		[until],
	);
	return useSyncExternalStore(subscribe, () => read(clock.now()));
}
