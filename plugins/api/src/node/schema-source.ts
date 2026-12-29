import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { OPERATIONS_FILE, WORKER_FILE } from "./types.ts";

const run = promisify(execFile);

const CHILD = fileURLToPath(
	new URL(
		`./schema-child${import.meta.url.slice(import.meta.url.lastIndexOf("."))}`,
		import.meta.url,
	),
);

/** The source of `.slotform/schema.ts`: client operation metadata and query input schemas, or an empty record without a worker. */
export async function schemaSource(
	cwd: string,
	env: NodeJS.ProcessEnv,
): Promise<string> {
	const hasWorker =
		existsSync(join(cwd, OPERATIONS_FILE)) &&
		existsSync(join(cwd, WORKER_FILE));
	return render(hasWorker ? await routerOf(cwd, env) : {});
}

async function routerOf(cwd: string, env: NodeJS.ProcessEnv): Promise<unknown> {
	try {
		const { stdout } = await run(process.execPath, [CHILD, cwd], {
			maxBuffer: 256 * 1024 * 1024,
			env,
		});
		return JSON.parse(stdout);
	} catch (error) {
		const detail =
			(error as { stderr?: string }).stderr ??
			(error instanceof Error ? error.message : String(error));
		throw new Error(`generate: could not read the router's schema.\n${detail}`);
	}
}

function render(schema: unknown): string {
	return `export const SCHEMA = ${JSON.stringify(schema, null, "\t")} as const;\n`;
}
