import { readFileSync } from "node:fs";
import { auth } from "@slotform/auth";
import type { ContributionCtx } from "@slotform/cli";
import { GENERATED_DIR, plugin, slot, slotformSpec } from "@slotform/cli";
import {
	literalToProps,
	type ProviderSpec,
	type TsExpression,
	type TsImportSpec,
} from "@slotform/cli/ast";
import { cliSlots, emitArtifact } from "@slotform/cli/cli-slots";
import { react } from "@slotform/react";
import { type PreviewGlobal, screens } from "@slotform/screens";
import { deriveTheme } from "@slotform/ui-core/derive";
import { uiCoreGuide } from "@slotform/ui-core/manifest";
import { vite } from "@slotform/vite";
import { z } from "zod";
import { aggregateAppCss } from "./node/codegen.ts";
import { defaultFonts, type FontEntry } from "./node/fonts.ts";
import { lintPlugins } from "./node/lint.ts";
import { modeScriptPolicy } from "./node/mode.ts";
import {
	densityLayer,
	modeLayer,
	motionLayer,
	pageVariants,
	rootLayer,
	safeAreaUtilities,
	shadowBlocks,
	themeBlock,
	tokenSources,
	touchVariant,
} from "./node/theme.ts";
import {
	type CssBlock,
	type CssImport,
	type CssLayer,
	type CssSourceInline,
	type ReactUiOptions,
	reactUiOptionsSchema,
} from "./types.ts";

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

const appCssImports = slot.list<CssImport>({
	source: SOURCE,
	name: "appCssImports",
});

const appCssSources = slot.list<CssSourceInline>({
	source: SOURCE,
	name: "appCssSources",
});

const appCssBlocks = slot.list<CssBlock>({
	source: SOURCE,
	name: "appCssBlocks",
});

const appCssLayers = slot.list<CssLayer>({
	source: SOURCE,
	name: "appCssLayers",
});

const fonts = slot.derived({
	source: SOURCE,
	name: "fonts",
	compute: (_inp, ctx: ContributionCtx<ReactUiOptions>): FontEntry[] =>
		ctx.options.fonts ?? defaultFonts,
});

const resolvedTheme = slot.derived({
	source: SOURCE,
	name: "resolvedTheme",
	compute: (_inp, ctx: ContributionCtx<ReactUiOptions>) =>
		deriveTheme(ctx.options.theme),
});

const appCssSource = slot.derived({
	source: SOURCE,
	name: "appCssSource",
	inputs: {
		imports: appCssImports,
		sources: appCssSources,
		blocks: appCssBlocks,
		layers: appCssLayers,
	},
	compute: (inp): string | null => aggregateAppCss(inp),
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
		{ page: "rules", trigger: "Writing or editing any `.tsx` of the web app" },
		{
			page: "reference",
			trigger:
				"Importing a web component, or setting the theme, words, fonts or mode",
		},
		{
			page: "density",
			trigger:
				"Reasoning about density, a screen read from across a room, the page container or a phone's safe areas",
		},
		{
			page: "shots",
			trigger: "Shooting the app's screens with a browser driver",
		},
		{ page: "shell", trigger: "Giving a `Shell` or `Panes` a prop" },
		{
			page: "sidebar",
			trigger:
				"Nesting places with `children`, or reviewing how the sidebar's groups open and fold",
		},
		{
			page: "pane",
			trigger:
				"Giving a `Pane` a prop, its record's head, its body or its foot",
		},
		{
			page: "pane-bar",
			trigger: "Giving a `Pane` its acts, its context pick or its way back",
		},
		{
			page: "containers",
			trigger: "Giving a `Gate`, `Sheet`, `Banner`, `Columns` or `Card` a prop",
		},
		{
			page: "controls",
			trigger:
				"Giving a `Button`, `Input`, `Picker`, `Switch` or `Slider` a prop",
		},
		{ page: "section", trigger: "Giving a `Section` a prop or its rows" },
		{
			page: "table",
			trigger: "Giving a `Table` a prop, its columns or its row regions",
		},
		{
			page: "content",
			trigger: "Giving a `Toolbar`, `Rules` or `Thread` a prop",
		},
		{ page: "drag", trigger: "Making rows drag, drop or reorder" },
		{
			page: "blocks",
			trigger:
				"Giving a `Text`, `Prose`, `Code`, `Diff`, `Stages`, `Image`, `Gallery` or `QrCode` a prop",
		},
		{ page: "figures", trigger: "Giving a `Stats` or `BarChart` a prop" },
		{
			page: "forms",
			trigger: "Writing a `Form`, its fields, its steps or how it commits",
		},
		{
			page: "acts",
			trigger:
				"Giving an `ActionBar` its acts, a `Table`'s chosen bar, or calling `toast()` or `confirm()`",
		},
		{
			page: "canvas",
			trigger: "Drawing a graph of nodes and edges, a workflow or a journey",
		},
		{
			page: "canvas-view",
			trigger:
				"Reviewing how a canvas pans and zooms by pointer, wheel or touch",
		},
		{
			page: "canvas-opening",
			trigger:
				"Reviewing where a canvas's view opens, or keeping a chosen node in view as the canvas resizes",
		},
		{
			page: "canvas-overview",
			trigger:
				"Giving canvas nodes their titles, or reviewing a canvas zoomed out",
		},
		{
			page: "canvas-layout",
			trigger:
				"Placing a canvas's nodes, standing a canvas in a `Pane`, or giving it a read",
		},
		{
			page: "canvas-editing",
			trigger: "Giving a canvas `onMove` or `onConnect`",
		},
		{
			page: "canvas-states",
			trigger:
				"Giving a canvas node `off`, a `warning`, a `status`, or a run's `path`",
		},
		{
			page: "canvas-choosing",
			trigger: "Giving a canvas `onSelect`, `selected`, groups or an `act`",
		},
		{ page: "audio", trigger: "Playing sound or reading what is playing" },
		{
			page: "dock",
			trigger: "Placing the `Dock` or drawing a track's waveform",
		},
	],

	slots: {
		appCssImports,
		appCssSources,
		appCssBlocks,
		appCssLayers,
		fonts,
		resolvedTheme,
		appCssSource,
	},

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
				source: "@slotform/react-ui/node/mode",
				named: ["themeModePlugin"],
			}),
		),
		vite.slots.pluginCalls.contribute(async (ctx): Promise<TsExpression> => {
			const { defaultMode, loading } = await ctx.resolve(
				self.slots.resolvedTheme,
			);
			return {
				kind: "call",
				callee: { kind: "identifier", name: "themeModePlugin" },
				args: Object.values(literalToProps({ defaultMode, loading })),
			};
		}),
		vite.slots.clientHeaders.contribute(async (ctx) => {
			const { defaultMode, loading } = await ctx.resolve(
				self.slots.resolvedTheme,
			);
			return {
				"Content-Security-Policy": modeScriptPolicy(defaultMode, loading),
			};
		}),
		vite.slots.configImports.contribute(
			(): TsImportSpec => ({
				source: "@slotform/react-ui/node/canvas",
				named: ["canvasPlugin"],
			}),
		),
		vite.slots.pluginCalls.contribute(
			(): TsExpression => ({
				kind: "call",
				callee: { kind: "identifier", name: "canvasPlugin" },
				args: [],
			}),
		),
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
		vite.slots.pluginCalls.contribute(async (ctx): Promise<TsExpression> => {
			const entries = await ctx.resolve(self.slots.fonts);
			return {
				kind: "call",
				callee: { kind: "identifier", name: "themeFontsPlugin" },
				args: Object.values(literalToProps({ entries })),
			};
		}),

		auth.slots.reservedSlugs.contribute((ctx) =>
			ctx.resolve(react.slots.topLevelRoutes),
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
				order: 1,
			};
		}),

		react.slots.providers.contribute(
			async (ctx): Promise<ProviderSpec | undefined> => {
				const icon = await ctx.resolve(react.slots.icon);
				if (icon === null) return undefined;
				const lockup = {
					src: icon.light,
					...(icon.dark === undefined ? {} : { dark: icon.dark }),
					...(icon.logo === undefined
						? {}
						: {
								logo: icon.logo.light,
								...(icon.logo.dark === undefined
									? {}
									: { logoDark: icon.logo.dark }),
							}),
					name: ctx.app.name,
				};
				return {
					imports: [
						{
							source: "@slotform/react-ui/lib/lockup",
							named: ["LockupProvider"],
						},
					],
					wrap: {
						identifier: "LockupProvider",
						props: Object.entries(literalToProps({ lockup })).map(
							([name, value]) => ({ name, value }),
						),
					},
					order: 1,
				};
			},
		),

		cliSlots.lintPlugins.contribute(async (ctx) =>
			lintPlugins(await ctx.resolve(react.slots.routesDir)),
		),

		self.slots.appCssImports.contribute(() => ({
			url: "tailwindcss",
			source: "none",
		})),
		self.slots.appCssImports.contribute(() => "@slotform/react-ui/globals.css"),
		self.slots.appCssSources.contribute(() => tokenSources()),
		self.slots.appCssBlocks.contribute(async (ctx) =>
			themeBlock(await ctx.resolve(self.slots.resolvedTheme)),
		),
		self.slots.appCssBlocks.contribute(() => shadowBlocks()),
		self.slots.appCssBlocks.contribute(() => touchVariant()),
		self.slots.appCssBlocks.contribute(async (ctx) =>
			pageVariants(await ctx.resolve(self.slots.resolvedTheme)),
		),
		self.slots.appCssBlocks.contribute(() => safeAreaUtilities()),
		self.slots.appCssLayers.contribute(async (ctx) =>
			rootLayer(await ctx.resolve(self.slots.resolvedTheme)),
		),
		self.slots.appCssLayers.contribute(async (ctx) =>
			modeLayer(await ctx.resolve(self.slots.resolvedTheme)),
		),
		self.slots.appCssLayers.contribute(() => motionLayer()),
		self.slots.appCssLayers.contribute(async (ctx) =>
			densityLayer(await ctx.resolve(self.slots.resolvedTheme)),
		),

		react.slots.entryImports.contribute(
			(): TsImportSpec => ({ source: "./app.css", sideEffect: true }),
		),
		react.slots.routerBindings.contribute(
			async (ctx): Promise<TsImportSpec[] | undefined> => {
				if ((await ctx.resolve(react.slots.routesDir)) === null)
					return undefined;
				return [
					{
						source: "@slotform/react-ui/lib/navigate",
						named: ["bindRouter"],
					},
					{
						source: "@slotform/react-ui/lib/not-found",
						named: ["bindNotFound"],
					},
				];
			},
		),
		screens.slots.previewGlobals.contribute(
			async (ctx): Promise<PreviewGlobal[]> => {
				const { defaultMode } = await ctx.resolve(self.slots.resolvedTheme);
				return [
					{
						name: "mode",
						title: "Mode",
						values: ["light", "dark"],
						default: defaultMode ?? "light",
						checked: ["light", "dark"],
						apply: { classes: { dark: "dark" } },
					},
					{
						name: "density",
						title: "Density",
						values: ["desktop", "touch"],
						default: "desktop",
						byViewport: true,
						apply: { attribute: "data-density" },
					},
				];
			},
		),
		emitArtifact(`${GENERATED_DIR}/app.css`, self.slots.appCssSource),
		cliSlots.guide.contribute(() => uiCoreGuide),
	],
});

export type {
	FontEntry,
	ReactUiOptions,
	Theme,
	Words,
} from "./types.ts";
