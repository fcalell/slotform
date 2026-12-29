import { registerHooks } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { ClientDescriptor, OperationDescriptor } from "../operation.ts";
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

function metadataOf(operation: OperationDescriptor): ClientDescriptor {
	const { kind, input } = operation;
	return {
		...(kind === "query" ? { kind, input } : { kind }),
		scope: operation.scope,
		paging: operation.paging,
		stream: operation.stream,
		resumable: operation.resumable,
		reads: operation.reads,
		writes: operation.writes,
		records: operation.records,
		lifetime: operation.lifetime,
		maxAge: operation.maxAge,
		revisionField: operation.revisionField,
		revision: operation.revision,
	};
}

try {
	const { default: worker } = (await import(
		pathToFileURL(join(cwd, WORKER_FILE)).href
	)) as { default: Pick<WorkerExport, "exposed"> };
	const entries = Object.entries(worker.exposed("client"));
	const schema = Object.fromEntries(
		entries.map(([name, operation]) => [name, metadataOf(operation)]),
	);
	process.stdout.write(JSON.stringify(schema));
} catch (error) {
	process.stderr.write(
		error instanceof Error ? (error.stack ?? error.message) : String(error),
	);
	process.exit(1);
}
