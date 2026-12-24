import { plugin } from "@slotform/cli";
import type { ProviderSpec } from "@slotform/cli/ast";
import { cliSlots } from "@slotform/cli/cli-slots";
import { react } from "@slotform/react";
import { vite } from "@slotform/vite";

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
		react.slots.providers.contribute(async (ctx): Promise<ProviderSpec> => {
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
		react.slots.routerContext.contribute(() => ({
			source: "@slotform/query/tanstack-query",
			name: "useRouterContext",
		})),
		vite.slots.optimizeExclude.contribute(() => [
			"@slotform/query/tanstack-query",
		]),
		vite.slots.resolveDedupe.contribute(() => ["@tanstack/react-query"]),
	],
});
