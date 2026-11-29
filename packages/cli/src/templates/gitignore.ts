import { GENERATED_DIR } from "../lib/generated-dir.ts";

export function gitignoreTemplate(): string {
	return `${["node_modules", "dist", GENERATED_DIR, ".direnv", ".corepack"].join("\n")}\n`;
}
