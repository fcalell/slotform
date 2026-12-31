import { plugin, slotsOf } from "@slotform/cli";
import type { ProviderSpec } from "@slotform/cli/ast";
import { cliSlots } from "@slotform/cli/cli-slots";
import type { react } from "@slotform/react";
import type { vite } from "@slotform/vite";

const reactSlots = slotsOf<typeof react>("react");
const viteSlots = slotsOf<typeof vite>("vite");
const STATUS_FILE = "src/app/submission-status.ts";

export const query = plugin("query", {
	label: "Queries",

	requires: ["api"],

	dependencies: {
		"@tanstack/react-query": "^5.108.9",
	},

	guide: [
		{
			page: "queries",
			trigger:
				"Reading or writing through `api` on a screen, gating a control with an ability, or an outcome that stays unknown",
		},
	],

	contributes: [
		reactSlots.providers.contribute(async (ctx): Promise<ProviderSpec> => {
			const provider = {
				source: "@slotform/query/tanstack-query",
				named: ["QueryProvider"],
			};
			if (!(await ctx.fileExists(STATUS_FILE)))
				return {
					imports: [provider],
					wrap: { identifier: "QueryProvider" },
					order: 2,
				};
			return {
				imports: [
					provider,
					{ source: `../${STATUS_FILE}`, default: "submissionStatus" },
				],
				wrap: {
					identifier: "QueryProvider",
					props: [
						{
							name: "status",
							value: { kind: "identifier", name: "submissionStatus" },
						},
					],
				},
				order: 2,
			};
		}),
		cliSlots.lintPlugins.contribute(() => ({
			path: "@slotform/query/lint/no-query-library.grit",
			includes: ["src/**/*.{ts,tsx}"],
		})),
		reactSlots.routerContext.contribute(() => ({
			source: "@slotform/query/tanstack-query",
			name: "useRouterContext",
		})),
		viteSlots.optimizeExclude.contribute(() => [
			"@slotform/query/tanstack-query",
		]),
		viteSlots.resolveDedupe.contribute(() => ["@tanstack/react-query"]),
	],
});
