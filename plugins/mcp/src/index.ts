import { api } from "@slotform/api";
import { plugin } from "@slotform/cli";
import { MCP_PATH } from "./path.ts";

const MCP_FILE = "src/worker/mcp.ts";

/** Mount the app's MCP server on its API operations when src/worker/mcp.ts exists. */
export const mcp = plugin("mcp", {
	label: "MCP",
	requires: ["api"],
	guide: [
		{
			page: "tools",
			trigger: "Serving operations to MCP clients or writing src/worker/mcp.ts",
		},
	],
	contributes: [
		api.slots.mcpMount.contribute(async (ctx) => {
			if (!(await ctx.fileExists(MCP_FILE))) return null;
			if (!(await ctx.resolve(api.slots.routesHandler)))
				throw new Error(
					`mcp: ${MCP_FILE} lists operations of src/worker/routes, which has no routable file.`,
				);
			const path = (await ctx.resolve(api.slots.mcpAuth)) ? MCP_PATH : null;
			if (path && (await ctx.resolve(api.slots.rpcPrefix)) === path)
				throw new Error(
					`mcp: the prefix ${path} is where the MCP endpoint answers; pick another api({ prefix }).`,
				);
			return { source: `../${MCP_FILE}`, name: ctx.app.name, path };
		}),
		api.slots.routePrefixes.contribute(
			async (ctx) => (await ctx.resolve(api.slots.mcpMount))?.path ?? undefined,
		),
	],
});
