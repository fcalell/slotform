import { GENERATED_DIR } from "@slotform/cli";
import { LOCAL_PERSIST } from "@slotform/cloudflare";
import { runCommand } from "./exec.ts";

const WRANGLER_CONFIG = `${GENERATED_DIR}/wrangler.toml`;

export const MIGRATIONS_TABLE = "d1_migrations";

/** Which D1 a wrangler command reaches: the local one (its state under `persist`), or the deployed one of a wrangler environment, `null` being the top-level (production) one. */
export type D1Store =
	| { kind: "local"; persist?: string }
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
			? ["--local", "--persist-to", store.persist ?? LOCAL_PERSIST]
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

export function listMigrations(
	cwd: string,
	binding: string,
	store: D1Store,
	env: NodeJS.ProcessEnv,
): string {
	return wrangler(cwd, binding, store, ["migrations", "list"], [], env).stdout;
}

export function executeSql(
	cwd: string,
	binding: string,
	store: D1Store,
	command: string,
	env: NodeJS.ProcessEnv,
): void {
	wrangler(cwd, binding, store, ["execute"], ["--command", command], env);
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
