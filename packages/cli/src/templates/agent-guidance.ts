import { GUIDE_PATH } from "../lib/guide.ts";

const IMPORT = `@${GUIDE_PATH}`;
const AGENTS = "AGENTS.md";
const AGENTS_IMPORT = `@${AGENTS}`;
const BOOTSTRAP = `Slotform's guide index is \`${GUIDE_PATH}\`, generated: when it is missing, run \`pnpm install\`, then \`pnpm exec slotform generate\`. Read it before working on the app.`;

const names = (text: string | null, line: string): boolean =>
	text?.split("\n").some((l) => l.trim() === line) ?? false;

const appended = (existing: string | null, block: string): string => {
	const body = existing?.trimEnd() ?? "";
	return body === "" ? block : `${body}\n\n${block}`;
};

export function agentGuidance(
	agents: string | null,
	claude: string | null,
): Record<string, string> {
	const guided = names(agents, IMPORT) || names(claude, IMPORT);
	return {
		...(!guided && {
			[AGENTS]: appended(agents, `${BOOTSTRAP}\n\n${IMPORT}\n`),
		}),
		...(!names(claude, AGENTS_IMPORT) &&
			!names(claude, IMPORT) && {
				"CLAUDE.md": appended(claude, `${AGENTS_IMPORT}\n`),
			}),
	};
}
