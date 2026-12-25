import { GENERATED_DIR } from "@slotform/cli";
import type { TsExpression, TsImportSpec } from "@slotform/cli/ast";

export const WORKER_FILE = `${GENERATED_DIR}/worker.ts`;
export const OPERATIONS_FILE = `${GENERATED_DIR}/operations.ts`;

export const ROUTES_DIR = "src/worker/routes";
export const ROUTES_BARREL = `${ROUTES_DIR}/index.ts`;

export function importSource(file: string): string {
	return `../${file}`;
}

export const ROUTES_BARREL_IMPORT_SOURCE = importSource(ROUTES_BARREL);

export interface PluginRuntimeEntry {
	plugin: string;
	import: TsImportSpec;
	identifier: string;
	options: Record<string, TsExpression>;
}

export interface CallbackSpec {
	import: TsImportSpec;
	identifier: string;
}

export interface WorkerPayload {
	imports: TsImportSpec[];
	base: TsExpression;
	pluginRuntimes: PluginRuntimeEntry[];
	middlewareChain: MiddlewareCall[];
	handler: { identifier: string } | null;
	mcp: { identifier: string; name: string; served: boolean } | null;
	queue: { identifier: string } | null;
	scheduled: { identifier: string } | null;
	policy: { identifier: string } | null;
	provided: { identifier: string } | null;
	callbacks: Record<string, CallbackSpec>;
}

export interface MiddlewareCall {
	call: TsExpression;
	method: "use" | "useAfterContext";
}
