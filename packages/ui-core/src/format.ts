const BUILD = {
	number: (lang?: string, options?: Intl.NumberFormatOptions) =>
		new Intl.NumberFormat(lang, options),
	date: (lang?: string, options?: Intl.DateTimeFormatOptions) =>
		new Intl.DateTimeFormat(lang, options),
	relative: (lang?: string, options?: Intl.RelativeTimeFormatOptions) =>
		new Intl.RelativeTimeFormat(lang, options),
	collate: (lang?: string, options?: Intl.CollatorOptions) =>
		new Intl.Collator(lang, options),
};

type Build = typeof BUILD;
export type FormatterKind = keyof Build;

const made = new Map<string, unknown>();

export function formatterFor<K extends FormatterKind>(
	kind: K,
	lang?: string,
	options?: Parameters<Build[K]>[1],
): ReturnType<Build[K]> {
	const key = `${kind}\n${lang ?? ""}\n${JSON.stringify(options ?? {})}`;
	let formatter = made.get(key);
	if (formatter === undefined) {
		const build = BUILD[kind] as (
			lang?: string,
			options?: Parameters<Build[K]>[1],
		) => ReturnType<Build[K]>;
		formatter = build(lang, options);
		made.set(key, formatter);
	}
	return formatter as ReturnType<Build[K]>;
}

const DAY = 24 * 60 * 60 * 1000;

function daysApart(at: Date, now: Date): number {
	const day = (date: Date) =>
		new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
	return Math.round((day(at) - day(now)) / DAY);
}

export function momentWords(iso: string, now: Date, lang?: string): string {
	const at = new Date(iso);
	if (Number.isNaN(at.getTime())) return iso;
	const time = formatterFor("date", lang, { timeStyle: "short" }).format(at);
	const apart = daysApart(at, now);
	if (apart === 0) return time;
	if (Math.abs(apart) === 1 && typeof Intl.RelativeTimeFormat === "function")
		return `${formatterFor("relative", lang, { numeric: "auto" }).format(apart, "day")} ${time}`;
	return formatterFor("date", lang, {
		...(at.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
	}).format(at);
}

export function initials(name: string): string {
	const [local] = name.split("@", 1);
	return (local ?? "")
		.split(/[\s._-]+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((word) => word[0]?.toUpperCase() ?? "")
		.join("");
}
