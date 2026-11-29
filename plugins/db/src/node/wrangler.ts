import { GENERATED_DIR } from "@slotform/cli";
import { LOCAL_PERSIST } from "@slotform/cloudflare";
import { runCommand } from "./exec.ts";

const WRANGLER_CONFIG = `${GENERATED_DIR}/wrangler.toml`;

export const MIGRATIONS_TABLE = "d1_migrations";

function localD1Flags(persist = LOCAL_PERSIST): string[] {
	return ["--local", "--persist-to", persist, "--config", WRANGLER_CONFIG];
}

function remoteD1Flags(): string[] {
	return ["--remote", "--config", WRANGLER_CONFIG];
}

export function migrationsApply(
	cwd: string,
	databaseName: string,
	target: "local" | "remote",
	env: NodeJS.ProcessEnv,
	persist?: string,
): void {
	const flags = target === "local" ? localD1Flags(persist) : remoteD1Flags();
	runCommand(
		"npx",
		["wrangler", "d1", "migrations", "apply", databaseName, ...flags],
		cwd,
		env,
	);
}

export function executeSql(
	cwd: string,
	databaseName: string,
	target: "local" | "remote",
	command: string,
	env: NodeJS.ProcessEnv,
): void {
	const flags = target === "local" ? localD1Flags() : remoteD1Flags();
	runCommand(
		"npx",
		["wrangler", "d1", "execute", databaseName, ...flags, "--command", command],
		cwd,
		env,
	);
}

export function executeSqlFile(
	cwd: string,
	databaseName: string,
	target: "local" | "remote",
	file: string,
	env: NodeJS.ProcessEnv,
	persist?: string,
): void {
	const flags = target === "local" ? localD1Flags(persist) : remoteD1Flags();
	runCommand(
		"npx",
		["wrangler", "d1", "execute", databaseName, ...flags, "--file", file],
		cwd,
		env,
	);
}
