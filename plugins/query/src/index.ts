import { plugin } from "@slotform/cli";
import type { ProviderSpec } from "@slotform/cli/ast";
import { react } from "@slotform/react";
import { vite } from "@slotform/vite";

export const query = plugin("query", {
	label: "Queries",

	requires: ["api"],

	dependencies: {
		"@orpc/tanstack-query": "^1.16.2",
		"@tanstack/react-query": "^5.107.1",
	},

	guide: [
		{
			page: "reads",
			trigger:
				"Drawing a query on a screen: `.read`, `.at`, `combine`, `Datum`, or which frame holds a read",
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
			trigger: "Wrapping an app in `QueryProvider`, or passing it `listen`",
		},
	],

	contributes: [
		react.slots.providers.contribute(
			(): ProviderSpec => ({
				imports: [
					{
						source: "@slotform/query/tanstack-query",
						named: ["QueryProvider"],
					},
					{
						source: "@slotform/ui-core/paint",
						named: ["paintWait"],
					},
				],
				wrap: {
					identifier: "QueryProvider",
					props: [
						{ name: "hold", value: { kind: "identifier", name: "paintWait" } },
					],
				},
				order: 2,
			}),
		),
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
