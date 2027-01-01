const DAY_MS = 86_400_000;

const startOf = (day: string): number => Date.parse(`${day}T00:00:00Z`);
const keyOf = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

export function calendarWords(locale: string) {
	const format = (options: Intl.DateTimeFormatOptions) => {
		const words = new Intl.DateTimeFormat(locale, {
			timeZone: "UTC",
			calendar: "gregory",
			...options,
		});
		return (day: string) => words.format(startOf(day));
	};
	const date = {
		weekday: "long",
		day: "numeric",
		month: "long",
	} satisfies Intl.DateTimeFormatOptions;
	const longDay = format(date);
	const withYear = format({ ...date, year: "numeric" });
	return {
		longDay,
		weekday: format({ weekday: "short" }),
		numberOf: format({ day: "numeric" }),
		monthOf: format({ month: "long", year: "numeric" }),
		fullDay: (day: string, today: string) =>
			day.slice(0, 4) === today.slice(0, 4) ? longDay(day) : withYear(day),
	};
}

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
