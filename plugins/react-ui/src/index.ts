import { readFileSync } from "node:fs";
import type { ContributionCtx } from "@slotform/cli";
import {
	GENERATED_DIR,
	plugin,
	slot,
	slotformSpec,
	slotsOf,
} from "@slotform/cli";
import {
	literalToProps,
	type ProviderSpec,
	type TsExpression,
	type TsImportSpec,
} from "@slotform/cli/ast";
import { cliSlots, emitArtifact } from "@slotform/cli/cli-slots";
import { react } from "@slotform/react";
import type { PreviewGlobal, screens } from "@slotform/screens";
import { uiCoreGuide } from "@slotform/ui-core/manifest";
import { vite } from "@slotform/vite";
import { z } from "zod";
import { appCss } from "./node/codegen.ts";
import { lintPlugins } from "./node/lint.ts";
import { modeScriptPolicy } from "./node/mode.ts";
import { type ReactUiOptions, reactUiOptionsSchema } from "./types.ts";

const SOURCE = "react-ui";

const tailwindPeers = z
	.object({
		peerDependencies: z.object({
			tailwindcss: z.string(),
			"@tailwindcss/vite": z.string(),
		}),
	})
	.parse(
		JSON.parse(
			readFileSync(new URL("../package.json", import.meta.url), "utf8"),
		),
	).peerDependencies;

const appCssSource = slot.derived({
	source: SOURCE,
	name: "appCssSource",
	compute: (_inp, ctx: ContributionCtx<ReactUiOptions>): string =>
		appCss(ctx.options.theme?.accent),
});

export const reactUi = plugin("react-ui", {
	label: "Design System",

	schema: reactUiOptionsSchema,

	requires: ["react", "vite"],

	dependencies: {
		"@slotform/ui-core": slotformSpec(),
		tailwindcss: tailwindPeers.tailwindcss,
	},
	devDependencies: {
		"@tailwindcss/vite": tailwindPeers["@tailwindcss/vite"],
	},

	guide: [
		{
			page: "web",
			trigger:
				"Building a workspace, following links or taking screenshots with your own browser driver",
		},
	],

	slots: { appCssSource },

	contributes: (self) => [
		vite.slots.configImports.contribute(
			(): TsImportSpec => ({
				source: "@tailwindcss/vite",
				default: "tailwindcss",
			}),
		),
		vite.slots.pluginCalls.contribute(
			(): TsExpression => ({
				kind: "call",
				callee: { kind: "identifier", name: "tailwindcss" },
				args: [],
			}),
		),
		vite.slots.configImports.contribute(
			(): TsImportSpec => ({
				source: "@slotform/react-ui/node/fonts",
				named: ["themeFontsPlugin"],
			}),
		),
		vite.slots.configImports.contribute(
			(): TsImportSpec => ({
				source: "@slotform/react-ui/node/glyphs",
				named: ["glyphsPlugin"],
			}),
		),
		vite.slots.pluginCalls.contribute(
			(): TsExpression => ({
				kind: "call",
				callee: { kind: "identifier", name: "glyphsPlugin" },
				args: [],
			}),
		),
		vite.slots.configImports.contribute(
			(): TsImportSpec => ({
				source: "@slotform/react-ui/node/mode",
				named: ["themeModePlugin"],
			}),
		),
		vite.slots.pluginCalls.contribute(
			(): TsExpression => ({
				kind: "call",
				callee: { kind: "identifier", name: "themeModePlugin" },
				args: Object.values(
					literalToProps({
						mode: self.options.theme?.mode,
						accent: self.options.theme?.accent,
					}),
				),
			}),
		),
		vite.slots.clientHeaders.contribute(() => ({
			"Content-Security-Policy": modeScriptPolicy(self.options.theme?.mode),
		})),
		vite.slots.configImports.contribute(
			(): TsImportSpec => ({ source: "node:url", named: ["fileURLToPath"] }),
		),
		vite.slots.fsAllow.contribute(
			(): TsExpression => ({
				kind: "call",
				callee: { kind: "identifier", name: "searchForWorkspaceRoot" },
				args: [
					{
						kind: "call",
						callee: { kind: "identifier", name: "fileURLToPath" },
						args: [
							{
								kind: "call",
								callee: {
									kind: "member",
									object: { kind: "identifier", name: "import.meta" },
									property: "resolve",
								},
								args: [{ kind: "string", value: "@slotform/react-ui" }],
							},
						],
					},
				],
			}),
		),
		vite.slots.pluginCalls.contribute(
			(): TsExpression => ({
				kind: "call",
				callee: { kind: "identifier", name: "themeFontsPlugin" },
				args: [],
			}),
		),

		react.slots.providers.contribute((): ProviderSpec | undefined => {
			const words = self.options.words;
			if (!words) return undefined;
			return {
				imports: [
					{
						source: "@slotform/ui-core/react/words",
						named: ["WordsProvider"],
					},
				],
				wrap: {
					identifier: "WordsProvider",
					props: Object.entries(literalToProps({ words })).map(
						([name, value]) => ({ name, value }),
					),
				},
				order: 0,
			};
		}),

		cliSlots.lintPlugins.contribute(async (ctx) =>
			lintPlugins(await ctx.resolve(react.slots.routesDir)),
		),

		react.slots.entryImports.contribute(
			(): TsImportSpec => ({ source: "./app.css", sideEffect: true }),
		),
		react.slots.entryImports.contribute(
			(): TsImportSpec => ({
				source: "@slotform/react-ui/lib/look",
				sideEffect: true,
			}),
		),
		react.slots.routerBindings.contribute(
			async (ctx): Promise<TsImportSpec | undefined> => {
				if ((await ctx.resolve(react.slots.routesDir)) === null)
					return undefined;
				return {
					source: "@slotform/react-ui/lib/router",
					named: ["bindRouter"],
				};
			},
		),
		slotsOf<typeof screens>("screens").previewGlobals.contribute(
			(): PreviewGlobal[] => [
				{
					name: "mode",
					title: "Mode",
					values: ["light", "dark"],
					default: self.options.theme?.mode ?? "light",
					checked: ["light", "dark"],
					apply: { classes: { dark: "dark" } },
				},
			],
		),
		emitArtifact(`${GENERATED_DIR}/app.css`, self.slots.appCssSource),
		cliSlots.guide.contribute(() => uiCoreGuide),
	],
});

export type {
	ReactUiOptions,
	Theme,
	Words,
} from "./types.ts";
