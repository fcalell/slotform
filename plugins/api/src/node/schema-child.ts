import { registerHooks } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { WorkerExport } from "../worker/index.ts";
import { OPERATIONS_FILE, WORKER_FILE } from "./types.ts";

const [cwd] = process.argv.slice(2);
if (cwd === undefined) throw new Error("schema-child: no project directory");

const procedure = pathToFileURL(join(cwd, OPERATIONS_FILE)).href;
registerHooks({
	resolve: (specifier, context, next) =>
		next(
			specifier === "virtual:slotform-operations" ? procedure : specifier,
			context,
		),
});

try {
	const { default: worker } = (await import(
		pathToFileURL(join(cwd, WORKER_FILE)).href
	)) as { default: Pick<WorkerExport, "exposed"> };
	process.stdout.write(JSON.stringify(worker.exposed("client")));
} catch (error) {
	process.stderr.write(
		error instanceof Error ? (error.stack ?? error.message) : String(error),
	);
	process.exit(1);
}
