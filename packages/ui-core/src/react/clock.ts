import { useCallback, useState, useSyncExternalStore } from "react";
import { createClock, pendingAttempt } from "../clock.ts";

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

export function usePending(until: Date | undefined) {
	const end = until?.getTime();
	const now = useClock((at) => at, end ?? 0);
	const [attempt, setAttempt] = useState(() =>
		end === undefined ? undefined : pendingAttempt(end, now),
	);
	if (end !== undefined && attempt?.end !== end)
		setAttempt(pendingAttempt(end, now, attempt));
	return { end, attempt, now };
}
