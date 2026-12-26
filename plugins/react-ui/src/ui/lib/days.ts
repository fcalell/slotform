const DAY_MS = 86_400_000;

const startOf = (day: string): number => Date.parse(`${day}T00:00:00Z`);
const keyOf = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

const format = (options: Intl.DateTimeFormatOptions) => {
	const made = new Intl.DateTimeFormat("en-GB", {
		timeZone: "UTC",
		...options,
	});
	return (day: string) => made.format(startOf(day));
};

export const numberOf = (day: string): number => Number(day.slice(8));
export const monthOf = format({ month: "long", year: "numeric" });
const weekdayOf = format({ weekday: "long" });
const dateWords = format({ day: "numeric", month: "long" });
export const longDay = (day: string): string =>
	`${weekdayOf(day)} ${dateWords(day)}`;

export const fullDay = (day: string, today: string): string =>
	day.slice(0, 4) === today.slice(0, 4)
		? longDay(day)
		: `${longDay(day)} ${day.slice(0, 4)}`;

export const dayAfter = (day: string, by: number): string =>
	keyOf(startOf(day) + by * DAY_MS);

export const mondayOf = (day: string): string =>
	dayAfter(day, -((new Date(startOf(day)).getUTCDay() + 6) % 7));

const firstOf = (day: string): string => `${day.slice(0, 7)}-01`;

export function inMonth(day: string, by: number): string {
	const date = new Date(startOf(firstOf(day)));
	date.setUTCMonth(date.getUTCMonth() + by);
	return keyOf(date.getTime());
}

export const sameMonth = (one: string, other: string): boolean =>
	firstOf(one) === firstOf(other);

export function weeksOf(day: string): readonly string[] {
	const next = inMonth(day, 1);
	const weeks: string[] = [];
	for (
		let monday = mondayOf(firstOf(day));
		monday < next;
		monday = dayAfter(monday, 7)
	)
		weeks.push(monday);
	return weeks;
}
