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
			page: "reads",
			trigger:
				"Drawing a query on a screen: `.read`, `.select`, `select`, `Datum`, or which frame holds a read",
		},
		{
			page: "pages-and-streams",
			trigger:
				'Showing a paginated procedure\'s list (scrolled, windowed over a total, or behind "Show more"), or streaming a reply into a `Thread`',
		},
		{
			page: "preload",
			trigger:
				"A route should warm its reads before its screen mounts: `preload` from a `loader`",
		},
		{
			page: "acts",
			trigger:
				"Running a mutation from an act's `onAct`, drawing its failure with `refusal`, or saving a field as it changes (`useDraft`, `useAttempt`)",
		},
		{
			page: "abilities",
			trigger:
				"Gating a control or an act on what the caller may do: `ability` or `useAbility`",
		},
		{
			page: "provider",
			trigger:
				"Wrapping an app in `QueryProvider`, writing `src/app/submission-status.ts`, or passing `listen`",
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
