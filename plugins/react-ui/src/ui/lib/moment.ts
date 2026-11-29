import { momentWords } from "@slotform/ui-core/format";
import { pageLang } from "./lang.ts";

export function moment(
	iso: string,
	now = new Date(),
	lang = pageLang(),
): string {
	return momentWords(iso, now, lang);
}
