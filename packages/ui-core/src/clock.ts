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

export function timeLeft(end: number, now: number): string {
	return trackTime(Math.ceil((end - now) / 1000));
}

const UNITS: ReadonlyArray<readonly [Intl.RelativeTimeFormatUnit, number]> = [
	["second", 60],
	["minute", 60],
	["hour", 24],
	["day", 7],
	["week", 4.35],
	["month", 12],
	["year", Number.POSITIVE_INFINITY],
];

export function ageOf(
	moment: string,
	now: number,
): { value: number; unit: Intl.RelativeTimeFormatUnit } | null {
	const at = Date.parse(moment);
	if (Number.isNaN(at)) return null;
	let value = (at - now) / 1000;
	for (const [unit, size] of UNITS) {
		const whole = Math.round(value);
		if (Math.abs(whole) < size) return { value: whole, unit };
		value /= size;
	}
	return null;
}

export function ageLongest(format: Intl.RelativeTimeFormat): number {
	return Math.max(
		...UNITS.map(
			([unit, size]) =>
				format.format(-(Number.isFinite(size) ? Math.ceil(size) - 1 : 99), unit)
					.length,
		),
	);
}

export function ageWords(
	moment: string,
	now: number,
	format: Intl.RelativeTimeFormat,
): string {
	const age = ageOf(moment, now);
	return age ? format.format(age.value, age.unit) : moment;
}

export function ageShort(
	moment: string,
	now: number,
	unit: (unit: Intl.RelativeTimeFormatUnit) => Intl.NumberFormat,
	long: Intl.RelativeTimeFormat,
): string {
	const age = ageOf(moment, now);
	if (!age) return moment;
	if (age.value > 0) return long.format(age.value, age.unit);
	return unit(age.unit).format(Math.abs(age.value));
}

export function stampsTime(
	turn: { author: string; at?: string },
	before?: { author: string; at?: string },
): boolean {
	if (!before || before.author !== turn.author) return true;
	if (turn.at === undefined || before.at === undefined) return true;
	const now = Math.floor(Date.parse(turn.at) / 60000);
	const was = Math.floor(Date.parse(before.at) / 60000);
	return Number.isNaN(now) || now !== was;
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
