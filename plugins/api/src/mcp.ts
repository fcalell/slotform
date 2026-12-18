/** What `src/worker/mcp.ts` default-exports: the instructions an MCP client reads. Which operations it serves is each operation's own `expose: { mcp: true }` and `summary`. */
export interface McpDefinition {
	instructions: string;
}

export function defineMcp(definition: McpDefinition): McpDefinition {
	return definition;
}
