import {
	dedupeImports,
	renderTsSourceFile,
	type TsExpression,
	type TsImportSpec,
} from "@slotform/cli/ast";
import { runtimeChain } from "./codegen.ts";
import type { MiddlewareCall, PluginRuntimeEntry } from "./types.ts";

interface OperationsPayload {
	base: TsExpression;
	runtimes: PluginRuntimeEntry[];
	imports: TsImportSpec[];
	middlewareChain: MiddlewareCall[];
	middlewareImports: TsImportSpec[];
	statements: Record<string, readonly string[]> | null;
	entities: readonly string[];
}

const APP_BUILDER_IMPORT: TsImportSpec = {
	source: "@slotform/api/runtime",
	named: ["AppBuilder"],
	typeOnly: true,
};

const CREATE_OPERATIONS_IMPORT: TsImportSpec = {
	source: "@slotform/api/procedure",
	named: ["createJobs", "createOperations"],
};

const IDENT_RE = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

function renderStatementsType(
	statements: Record<string, readonly string[]> | null,
): string {
	if (statements === null) return "Record<never, never>";
	const entries = Object.entries(statements).map(([key, actions]) => {
		const keyText = IDENT_RE.test(key) ? key : JSON.stringify(key);
		const tuple = actions.map((a) => JSON.stringify(a)).join(", ");
		return `\t${keyText}: readonly [${tuple}];`;
	});
	if (entries.length === 0) return "Record<never, never>";
	return `{\n${entries.join("\n")}\n}`;
}

function renderEntityType(entities: readonly string[]): string {
	if (entities.length === 0) return "string";
	return entities.map((name) => JSON.stringify(name)).join(" | ");
}

export function aggregateOperations(payload: OperationsPayload): string {
	const { chain, imports: runtimeImports } = runtimeChain(
		payload.base,
		payload.runtimes,
		payload.middlewareChain,
		{},
	);

	const importsText = renderTsSourceFile({
		imports: dedupeImports([
			...payload.imports,
			...runtimeImports,
			...payload.middlewareImports,
			APP_BUILDER_IMPORT,
			CREATE_OPERATIONS_IMPORT,
		]),
		statements: [{ kind: "const", name: "__chain", value: chain }],
	});

	const statementsType = renderStatementsType(payload.statements);
	const entityType = renderEntityType(payload.entities);

	return `${importsText}
// Type-only: \`__chain\` mirrors the runtime plugin composition in
// .slotform/worker.ts so \`WorkerContext\` matches the real request context
// without re-deriving each runtime factory's generics by hand. Never
// exported or called further — only its type is used below.
type ContextOf<B> = B extends AppBuilder<infer C> ? C : never;
// Exported so post-context middleware can type \`slotformContext<WorkerContext>(c)\`.
// Import it type-only: this module imports the middleware file back, and only
// erasure keeps that from being a real cycle.
export type WorkerContext = ContextOf<typeof __chain>;
type RbacStatements = ${statementsType};
export type Entity = ${entityType};

// Types the client's \`invalidateForWrites\` and a query's \`meta.reads\` over
// \`Entity\` (type-only: nothing reaches the bundle). \`worker.ts\` re-exports
// \`Entity\`, so an app's program loads this file with the router type. The
// import puts the module in the program, which an augmentation alone does not.
import type {} from "@slotform/api/query-invalidation";
declare module "@slotform/api/query-invalidation" {
	interface Register {
		entity: Entity;
	}
}

// What a queue or cron handler and a node service's \`jobContext()\` receive: a
// request's context without the request (no \`httpRequest\`, headers or user). A
// mapped type, not \`Omit\`: the base context's index signature would make
// \`Omit\` drop every named key.
export type JobContext = {
	[K in keyof WorkerContext as string extends K
		? never
		: K extends "httpRequest" | "reqHeaders" | "resHeaders"
			? never
			: K]: WorkerContext[K];
};
export const { defineQueue, defineScheduled } = createJobs<JobContext>();

// Types a node service's \`jobContext()\`, which imports nothing of the app.
declare module "@slotform/api/procedure" {
	interface Register {
		jobContext: JobContext;
	}
}

export const { query, mutation } = createOperations<
	WorkerContext,
	RbacStatements,
	Entity
>();
`;
}
