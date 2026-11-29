import {
	ageLongest,
	ageWords,
	ageShort as shortOf,
} from "@slotform/ui-core/clock";
import { formatterFor } from "@slotform/ui-core/format";
import { pageLang } from "./lang.ts";

export function age(moment: string, now = Date.now()): string {
	const format = formatterFor("relative", pageLang(), { numeric: "auto" });
	return ageWords(moment, now, format);
}

export function ageShort(moment: string, now = Date.now()): string {
	const lang = pageLang();
	return shortOf(
		moment,
		now,
		(unit) =>
			formatterFor("number", lang, {
				style: "unit",
				unit,
				unitDisplay: "short",
			}),
		formatterFor("relative", lang, { numeric: "auto" }),
	);
}

const longest = new Map<string, number>();

export function ageWidest(): number {
	const lang = pageLang();
	let known = longest.get(lang ?? "");
	if (known === undefined) {
		known = ageLongest(formatterFor("relative", lang, { numeric: "auto" }));
		longest.set(lang ?? "", known);
	}
	return known;
}
