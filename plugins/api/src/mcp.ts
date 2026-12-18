import type { Outcome } from "./operation.ts";
import type { JsonSchema } from "./schema.ts";

/** A tool an app serves at run time beside its operations: its MCP name, the description an agent reads, the JSON Schema of its arguments and whether it only reads. */
export interface McpProvidedTool {
	name: string;
	summary: string;
	input: JsonSchema;
	readOnly?: boolean;
}

/** Tools an app defines at run time rather than as operations, such as an installed extension's: `list` names those the caller in `context` may see, and `call` runs one as that caller and answers with an operation's outcome, refusing a name it does not serve as `unknown`. A name an operation already holds is always the operation's. */
export interface McpProvider {
	list(
		context: Record<string, unknown>,
	): readonly McpProvidedTool[] | Promise<readonly McpProvidedTool[]>;
	call(
		context: Record<string, unknown>,
		name: string,
		input: unknown,
	): Promise<Outcome>;
}

/** What `src/worker/mcp.ts` default-exports: the instructions an MCP client reads, and optionally `tools`, the run-time tools served beside the operations. Which operations it serves is each operation's own `expose: { mcp: true }` and `summary`. */
export interface McpDefinition {
	instructions: string;
	tools?: McpProvider;
}

export function defineMcp(definition: McpDefinition): McpDefinition {
	return definition;
}
