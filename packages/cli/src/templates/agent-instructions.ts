import { GUIDE_PATH } from "../lib/guide.ts";

export const AGENT_INSTRUCTIONS = [
	{ file: "AGENTS.md", imports: GUIDE_PATH },
	{ file: "CLAUDE.md", imports: "AGENTS.md" },
] as const;

export function withImport(
	existing: string | null,
	imports: string,
): string | null {
	const line = `@${imports}`;
	if (existing === null) return `${line}\n`;
	if (existing.split("\n").some((other) => other.trim() === line)) return null;
	const body = existing.trimEnd();
	return body === "" ? `${line}\n` : `${body}\n\n${line}\n`;
}
