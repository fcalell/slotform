import { GENERATED_DIR } from "@slotform/cli";
import { runCommand } from "../exec.ts";
import type { MigrationStatus } from "../tooling.ts";

const WRANGLER_CONFIG = `${GENERATED_DIR}/wrangler.toml`;

/** Which D1 a wrangler command reaches: the local one (its state under `persist`), or the deployed one of a wrangler environment, `null` being the top-level (production) one. */
export type D1Store =
	| { kind: "local"; persist: string }
	| { kind: "remote"; environment: string | null };

function wrangler(
	cwd: string,
	binding: string,
	store: D1Store,
	command: string[],
	args: string[],
	env: NodeJS.ProcessEnv,
): { stdout: string } {
	const where =
		store.kind === "local"
			? ["--local", "--persist-to", store.persist]
			: [
					"--remote",
					...(store.environment ? ["--env", store.environment] : []),
				];
	const explicit = { ...env };
	delete explicit.CLOUDFLARE_ENV;
	return runCommand(
		"npx",
		[
			"wrangler",
			"d1",
			...command,
			binding,
			...where,
			"--config",
			WRANGLER_CONFIG,
			...args,
		],
		cwd,
		explicit,
	);
}

export function migrationsApply(
	cwd: string,
	binding: string,
	store: D1Store,
	env: NodeJS.ProcessEnv,
): void {
	wrangler(cwd, binding, store, ["migrations", "apply"], [], env);
}

function listMigrations(
	cwd: string,
	binding: string,
	store: D1Store,
	env: NodeJS.ProcessEnv,
): string {
	return wrangler(cwd, binding, store, ["migrations", "list"], [], env).stdout;
}

export function executeSqlFile(
	cwd: string,
	binding: string,
	store: D1Store,
	file: string,
	env: NodeJS.ProcessEnv,
): void {
	wrangler(cwd, binding, store, ["execute"], ["--file", file], env);
}

export function queryD1(
	cwd: string,
	binding: string,
	store: D1Store,
	command: string,
	env: NodeJS.ProcessEnv,
): Array<Record<string, unknown>> {
	const { stdout } = wrangler(
		cwd,
		binding,
		store,
		["execute"],
		["--json", "--command", command],
		env,
	);
	const parsed = JSON.parse(stdout) as Array<{
		results?: Array<Record<string, unknown>>;
		success?: boolean;
	}>;
	const [first] = parsed;
	if (!first || first.success === false)
		throw new Error(`wrangler d1 execute did not succeed: ${command}`);
	return first.results ?? [];
}

export async function d1Status(
	cwd: string,
	binding: string,
	store: D1Store,
	env: NodeJS.ProcessEnv,
): Promise<MigrationStatus> {
	const stdout = listMigrations(cwd, binding, store, env);
	return {
		target:
			store.kind === "remote"
				? `remote D1 ${binding}${store.environment ? ` of environment "${store.environment}"` : ""}`
				: `local D1 ${binding}`,
		lines: stdout.split("\n"),
		problem: null,
	};
}
