import { GUIDE_PATH } from "../lib/guide.ts";

const IMPORT = `@${GUIDE_PATH}`;

export function claudeMdTemplate(existing: string | null): string | null {
	if (existing === null) return `${IMPORT}\n`;
	if (existing.split("\n").some((line) => line.trim() === IMPORT)) return null;
	const body = existing.trimEnd();
	return body === "" ? `${IMPORT}\n` : `${body}\n\n${IMPORT}\n`;
}
