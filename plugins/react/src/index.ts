import type { ContributionCtx } from "@slotform/cli";
import { GENERATED_DIR, plugin, slot } from "@slotform/cli";
import {
	type HtmlInjection,
	type ProviderSpec,
	renderHtml,
	type ScaffoldSpec,
	type TsExpression,
	type TsImportSpec,
} from "@slotform/cli/ast";
import { cliSlots, emitArtifact } from "@slotform/cli/cli-slots";
import {
	COMPILED_SOURCE,
	OTHER_DEPENDENCY,
} from "@slotform/cli/compiled-source";
import { type AppPlugin, vite } from "@slotform/vite";
import {
	aggregateEntry,
	aggregateProviders,
	rootRoute,
} from "./node/codegen.ts";
import { routerPluginFor } from "./node/router-plugin.ts";
import {
	generateRouteTree,
	ROUTE_TREE,
	ROUTES_DTS,
	routerPaths,
	topLevelSegments,
} from "./node/routes.ts";
import {
	type AppIcon,
	type Mount,
	type NamedImport,
	type ReactOptions,
	type RouterOptions,
	reactOptionsSchema,
} from "./types.ts";

const SOURCE = "react";

function regExp(source: string): TsExpression {
	return {
		kind: "new",
		callee: { kind: "identifier", name: "RegExp" },
		args: [{ kind: "string", value: source }],
	};
}

const ROLLDOWN_RUNTIME = "^\\x00rolldown/runtime\\.js$";

const providers = slot.list<ProviderSpec>({
	source: SOURCE,
	name: "providers",
	sortBy: (a, b) => a.order - b.order,
	uniqueBy: (p) => String(p.order),
});

const entryImports = slot.list<TsImportSpec>({
	source: SOURCE,
	name: "entryImports",
	sortBy: (a, b) => a.source.localeCompare(b.source),
});

const routerBindings = slot.list<TsImportSpec>({
	source: SOURCE,
	name: "routerBindings",
	sortBy: (a, b) => a.source.localeCompare(b.source),
});

const routerContext = slot.value<NamedImport | null>({
	source: SOURCE,
	name: "routerContext",
	override: true,
	seed: () => null,
});

const mountExpression = slot.value<Mount | null>({
	source: SOURCE,
	name: "mountExpression",
	override: true,
	seed: () => null,
});

const htmlShell = slot.value<URL | null>({
	source: SOURCE,
	name: "htmlShell",
	override: true,
	seed: () => null,
});

const htmlHead = slot.list<HtmlInjection>({
	source: SOURCE,
	name: "htmlHead",
	uniqueBy: (item) => {
		if (item.kind === "title") return "title";
		if (item.kind === "html-attr") return `html-attr:${item.name}`;
		return undefined;
	},
});

const htmlBodyEnd = slot.list<HtmlInjection>({
	source: SOURCE,
	name: "htmlBodyEnd",
});

const icon = slot.derived({
	source: SOURCE,
	name: "icon",
	compute: (_inputs, ctx: ContributionCtx<ReactOptions>): AppIcon | null => {
		const given = ctx.options.icon;
		if (given === undefined) return null;
		const icon = typeof given === "string" ? { light: given } : given;
		const logo = ctx.options.logo;
		if (logo === undefined) return icon;
		return { ...icon, logo: typeof logo === "string" ? { light: logo } : logo };
	},
});

const routesDir = slot.derived({
	source: SOURCE,
	name: "routesDir",
	compute: (_inputs, ctx: ContributionCtx<ReactOptions>): string | null => {
		const routes = ctx.options.routes;
		if (routes === false) return null;
		return routes?.dir ?? "src/app/routes";
	},
});

const routerOptions = slot.derived({
	source: SOURCE,
	name: "routerOptions",
	inputs: { dir: routesDir },
	compute: (inp): RouterOptions | null =>
		inp.dir === null
			? null
			: { autoCodeSplitting: true, ...routerPaths(inp.dir) },
});

const routerPlugin = slot.derived({
	source: SOURCE,
	name: "routerPlugin",
	inputs: { options: routerOptions },
	compute: (inp): AppPlugin | null =>
		inp.options === null ? null : routerPluginFor(inp.options),
});

const entrySource = slot.derived({
	source: SOURCE,
	name: "entrySource",
	inputs: { imports: entryImports, mount: mountExpression },
	compute: (inp): string | null => aggregateEntry(inp),
});

const htmlSource = slot.derived({
	source: SOURCE,
	name: "htmlSource",
	inputs: { shell: htmlShell, head: htmlHead, bodyEnd: htmlBodyEnd },
	compute: async (inp): Promise<string | null> =>
		inp.shell === null
			? null
			: renderHtml({
					shellSource: inp.shell,
					head: inp.head,
					bodyEnd: inp.bodyEnd,
				}),
});

const providersSource = slot.derived({
	source: SOURCE,
	name: "providersSource",
	inputs: { providers },
	compute: (inp): string => aggregateProviders(inp.providers),
});

const routesDtsSource = slot.derived({
	source: SOURCE,
	name: "routesDtsSource",
	inputs: { dir: routesDir },
	compute: (inp): string | null => (inp.dir === null ? null : ROUTES_DTS),
});

const topLevelRoutes = slot.derived({
	source: SOURCE,
	name: "topLevelRoutes",
	inputs: { dir: routesDir },
	compute: async (inp, ctx): Promise<string[]> =>
		inp.dir === null ? [] : topLevelSegments(ctx.cwd, inp.dir),
});

const homeScaffold = slot.value<ScaffoldSpec | null>({
	source: SOURCE,
	name: "homeScaffold",
	override: true,
	seed: async (ctx) => {
		const dir = await ctx.resolve(routesDir);
		return dir === null ? null : ctx.scaffold("home.tsx", `${dir}/index.tsx`);
	},
});

function iconLink(href: string, scheme: "light" | "dark"): HtmlInjection {
	const link: HtmlInjection = {
		kind: "link",
		rel: "icon",
		href,
		media: `(prefers-color-scheme: ${scheme})`,
	};
	if (/\.svg(?:[?#].*)?$/i.test(href)) link.type = "image/svg+xml";
	return link;
}

export const react = plugin("react", {
	label: "React",

	schema: reactOptionsSchema,

	guide: [
		{
			page: "web-app",
			trigger:
				"Setting the page's title, icon or language, the dev server's port, serving a static file, or reasoning about the web dev server and its API proxy",
		},
		{
			page: "routes",
			trigger:
				"Writing, moving or linking a web route file in `src/app/routes/`, or reading its params",
		},
		{ page: "add-a-route", trigger: "Adding a page or URL to the web app" },
	],

	requires: ["vite"],

	dependencies: {
		"@tanstack/react-router": "^1.171.0",
		react: "^19.3.1",
		"react-dom": "^19.3.1",
	},
	devDependencies: {
		"@babel/core": "^7.29.21",
		"@rolldown/plugin-babel": "^0.3.2",
		"@tanstack/router-generator": "^1.169.1",
		"@tanstack/router-plugin": "^1.170.1",
		"@types/react": "^19.3.4",
		"@types/react-dom": "^19.3.0",
		"@vitejs/plugin-react": "^6.4.0",
		"babel-plugin-react-compiler": "^1.0.0",
	},

	slots: {
		providers,
		entryImports,
		routerBindings,
		routerContext,
		mountExpression,
		htmlShell,
		htmlHead,
		htmlBodyEnd,
		icon,
		routesDir,
		routerOptions,
		routerPlugin,
		entrySource,
		htmlSource,
		providersSource,
		routesDtsSource,
		topLevelRoutes,
		homeScaffold,
	},

	contributes: (self) => [
		vite.slots.configImports.contribute((): TsImportSpec[] => [
			{ source: "@vitejs/plugin-react", default: "react" },
			{ source: "@vitejs/plugin-react", named: ["reactCompilerPreset"] },
			{ source: "@rolldown/plugin-babel", default: "babel" },
		]),
		vite.slots.appPlugins.contribute(
			async (ctx): Promise<AppPlugin | undefined> =>
				(await ctx.resolve(self.slots.routerPlugin)) ?? undefined,
		),
		vite.slots.appPlugins.contribute(
			(): AppPlugin => ({
				call: {
					kind: "call",
					callee: { kind: "identifier", name: "refreshPolicyPlugin" },
					args: [
						{
							kind: "member",
							object: { kind: "identifier", name: "react" },
							property: "preambleCode",
						},
					],
				},
				imports: [
					{
						source: "@slotform/react/node/refresh",
						named: ["refreshPolicyPlugin"],
					},
				],
			}),
		),
		vite.slots.pluginCalls.contribute((): TsExpression[] => [
			{
				kind: "call",
				callee: { kind: "identifier", name: "react" },
				args: [
					{
						kind: "object",
						properties: [{ key: "exclude", value: regExp(OTHER_DEPENDENCY) }],
					},
				],
			},
			{
				kind: "call",
				callee: { kind: "identifier", name: "babel" },
				args: [
					{
						kind: "object",
						properties: [
							{
								key: "exclude",
								value: {
									kind: "array",
									items: [regExp(OTHER_DEPENDENCY), regExp(ROLLDOWN_RUNTIME)],
								},
							},
							{
								key: "presets",
								value: {
									kind: "array",
									items: [
										{
											kind: "call",
											callee: {
												kind: "identifier",
												name: "reactCompilerPreset",
											},
											args: [
												{
													kind: "object",
													properties: [
														{
															key: "sources",
															value: {
																kind: "arrow",
																params: [{ name: "filename" }],
																body: {
																	kind: "call",
																	callee: {
																		kind: "member",
																		object: regExp(COMPILED_SOURCE),
																		property: "test",
																	},
																	args: [
																		{ kind: "identifier", name: "filename" },
																	],
																},
															},
														},
													],
												},
											],
										},
									],
								},
							},
						],
					},
				],
			},
		]),

		vite.slots.resolveDedupe.contribute(() => [
			"react",
			"react-dom",
			"@tanstack/react-router",
		]),

		self.slots.mountExpression.contribute(
			async (ctx): Promise<Mount | undefined> => {
				if ((await ctx.resolve(self.slots.routesDir)) === null)
					return undefined;
				const bindings = await ctx.resolve(self.slots.routerBindings);
				const context = await ctx.resolve(self.slots.routerContext);
				const calls = bindings.flatMap((spec) =>
					"named" in spec
						? spec.named.map(
								(n) => `${typeof n === "string" ? n : n.alias}(router);`,
							)
						: [],
				);
				return {
					imports: [
						...bindings,
						{ source: "react", named: ["StrictMode"] },
						{ source: "react-dom/client", named: ["createRoot"] },
						...(context
							? [{ source: context.source, named: [context.name] }]
							: []),
						{
							source: "@tanstack/react-router",
							named: ["createRouter", "RouterProvider"],
						},
						{ source: "./routeTree.gen.ts", named: ["routeTree"] },
						{ source: "virtual:slotform-providers", default: "Providers" },
					],
					body: [
						"const router = createRouter({",
						"\trouteTree,",
						"\tdefaultPreloadStaleTime: 0,",
						"\tcontext: undefined as never,",
						"});",
						...calls,
						"",
						"function App() {",
						`\treturn <RouterProvider router={router}${context ? ` context={${context.name}()}` : ""} />;`,
						"}",
						"",
						'createRoot(document.getElementById("app") as HTMLElement).render(',
						"\t<StrictMode>",
						"\t\t<Providers>",
						"\t\t\t<App />",
						"\t\t</Providers>",
						"\t</StrictMode>,",
						");",
					].join("\n"),
				};
			},
		),

		self.slots.htmlShell.contribute((ctx): URL => ctx.template("shell.html")),

		self.slots.htmlHead.contribute(
			(): HtmlInjection => ({
				kind: "html-attr",
				name: "lang",
				value: self.options.lang ?? "en",
			}),
		),
		self.slots.htmlHead.contribute(
			(ctx): HtmlInjection => ({
				kind: "title",
				value: self.options.title ?? ctx.app.name,
			}),
		),
		self.slots.htmlHead.contribute((): HtmlInjection | undefined => {
			const { description } = self.options;
			if (!description) return undefined;
			return { kind: "meta", name: "description", content: description };
		}),
		self.slots.htmlHead.contribute((): HtmlInjection | undefined => {
			const { themeColor } = self.options;
			if (!themeColor) return undefined;
			return { kind: "meta", name: "theme-color", content: themeColor };
		}),
		self.slots.htmlHead.contribute(async (ctx): Promise<HtmlInjection[]> => {
			const icon = await ctx.resolve(self.slots.icon);
			if (icon === null) return [{ kind: "link", rel: "icon", href: "data:," }];
			if (icon.dark === undefined) {
				return [{ kind: "link", rel: "icon", href: icon.light }];
			}
			return [iconLink(icon.light, "light"), iconLink(icon.dark, "dark")];
		}),
		self.slots.htmlBodyEnd.contribute(
			async (ctx): Promise<HtmlInjection | undefined> => {
				if ((await ctx.resolve(self.slots.entrySource)) === null) {
					return undefined;
				}
				return { kind: "script", type: "module", src: "/entry.tsx" };
			},
		),

		emitArtifact(`${GENERATED_DIR}/entry.tsx`, self.slots.entrySource),
		emitArtifact(`${GENERATED_DIR}/index.html`, self.slots.htmlSource),
		emitArtifact(
			`${GENERATED_DIR}/virtual-providers.tsx`,
			self.slots.providersSource,
		),
		emitArtifact(`${GENERATED_DIR}/routes.d.ts`, self.slots.routesDtsSource),

		cliSlots.devWatchers.contribute(async (ctx) => {
			const dir = await ctx.resolve(self.slots.routesDir);
			return dir === null ? undefined : { name: "routes", path: dir };
		}),

		cliSlots.postWrite.contribute(async (ctx) => {
			const dir = await ctx.resolve(self.slots.routesDir);
			if (dir === null) return undefined;
			return async () => [
				{
					path: ROUTE_TREE,
					content: await generateRouteTree(ctx.cwd, dir),
					rewritten: true,
				},
			];
		}),

		cliSlots.initScaffolds.contribute(async (ctx) => {
			const dir = await ctx.resolve(self.slots.routesDir);
			if (dir === null) return undefined;
			return {
				content: rootRoute(await ctx.resolve(self.slots.routerContext)),
				target: `${dir}/__root.tsx`,
				plugin: SOURCE,
			};
		}),
		cliSlots.initScaffolds.contribute(async (ctx) => {
			return (await ctx.resolve(self.slots.homeScaffold)) ?? undefined;
		}),
		cliSlots.initScaffolds.contribute((ctx) =>
			ctx.has("query")
				? ctx.scaffold("lib-api.ts", "src/app/lib/api.ts")
				: undefined,
		),
	],
});

export type { Mount, NamedImport, RouterOptions } from "./types.ts";
