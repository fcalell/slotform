import { GUIDE_PATH } from "../lib/guide.ts";

const IMPORT = `@${GUIDE_PATH}`;
const BOOTSTRAP = `Slotform's guide index is \`${GUIDE_PATH}\`, generated: when it is missing, run \`pnpm install\`, then \`pnpm exec slotform generate\`.`;

export function claudeMdTemplate(existing: string | null): string | null {
	const block = `${BOOTSTRAP}\n\n${IMPORT}\n`;
	if (existing === null) return block;
	if (existing.split("\n").some((line) => line.trim() === IMPORT)) return null;
	const body = existing.trimEnd();
	return body === "" ? block : `${body}\n\n${block}`;
}
