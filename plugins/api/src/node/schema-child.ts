import { registerHooks } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { clientSchema } from "../execute.ts";
import { PROCEDURE_FILE, WORKER_FILE } from "./types.ts";

const [cwd] = process.argv.slice(2);
if (cwd === undefined) throw new Error("schema-child: no project directory");

const procedure = pathToFileURL(join(cwd, PROCEDURE_FILE)).href;
registerHooks({
	resolve: (specifier, context, next) =>
		next(
			specifier === "virtual:slotform-procedure" ? procedure : specifier,
			context,
		),
});

try {
	const { default: worker } = (await import(
		pathToFileURL(join(cwd, WORKER_FILE)).href
	)) as { default: { _router: unknown } };
	process.stdout.write(JSON.stringify(clientSchema(worker._router)));
} catch (error) {
	process.stderr.write(
		error instanceof Error ? (error.stack ?? error.message) : String(error),
	);
	process.exit(1);
}
