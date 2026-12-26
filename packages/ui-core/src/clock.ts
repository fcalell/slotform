import { createStore } from "./store.ts";

export function trackTime(seconds: number): string {
	const whole = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
	const hours = Math.floor(whole / 3600);
	const minutes = Math.floor((whole % 3600) / 60);
	const rest = String(whole % 60).padStart(2, "0");
	return hours > 0
		? `${hours}:${String(minutes).padStart(2, "0")}:${rest}`
		: `${minutes}:${rest}`;
}

export interface PendingAttempt {
	readonly start: number;
	readonly end: number;
	readonly from: number;
}

export function pendingShare(run: PendingAttempt, now: number): number {
	if (now >= run.end || run.end <= run.start) return 1;
	const through = Math.max(0, (now - run.start) / (run.end - run.start));
	return run.from + (1 - run.from) * through;
}

export function pendingAttempt(
	end: number,
	now: number,
	last?: PendingAttempt,
): PendingAttempt {
	return { start: now, end, from: last ? pendingShare(last, now) : 0 };
}

const CLOCK_TICK_MS = 1000;

/** The one coarse clock every live pending bar and age reads: it ticks once a second while a reader holds it, each reader leaving once now passes its `until`, and stops when none is left. */
export function createClock(): {
	hold(hear: () => void, until: number): () => void;
	now(): number;
} {
	const clock = createStore(Date.now(), {
		source: (store) => {
			const timer = setInterval(() => store.set(Date.now()), CLOCK_TICK_MS);
			return () => clearInterval(timer);
		},
	});
	return {
		hold(hear, until) {
			if (clock.size === 0) clock.set(Date.now());
			if (clock.get() >= until) return () => {};
			const leave = clock.subscribe(() => {
				if (clock.get() >= until) leave();
				hear();
			});
			return leave;
		},
		now() {
			if (clock.size === 0 && Date.now() - clock.get() >= CLOCK_TICK_MS) {
				clock.set(Date.now());
			}
			return clock.get();
		},
	};
}
