import type { Executor } from "./execute.ts";
import { createMcpEndpoint, type McpEndpoint } from "./worker/mcp.ts";

/** What `defineMcp` takes: the instructions an MCP client reads. Which operations it serves is each operation's own `expose: { mcp: true }` and `summary`, a route's or one `src/worker/provided.ts` defines at run time. */
export interface McpDefinition {
	instructions: string;
}

/** What `src/worker/mcp.ts` default-exports: the app's MCP server, which the worker opens over its operations. The server comes with this file, so an app without it bundles none. */
export interface McpServer {
	open(app: { executor: Executor; name: string }): McpEndpoint;
}

/** Defines the app's MCP server, the default export of `src/worker/mcp.ts`. */
export function defineMcp({ instructions }: McpDefinition): McpServer {
	return { open: (app) => createMcpEndpoint({ ...app, instructions }) };
}
