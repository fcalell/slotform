import { existsSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve, sep } from "node:path";
import type { NamedImport } from "@slotform/react";
import type { Plugin, ViteDevServer } from "vite";
import type { PreviewGlobal, PreviewPartModule } from "../types.ts";
import type { ScreenState } from "../ui/answers.ts";
import { syncStories } from "./stories.ts";

export interface ScreensModuleOptions {
	slotformDir: string;
	fixtures: string;
	plays: string;
	entryImports: string[];
	routerBindings: NamedImport[];
	routerContext: NamedImport | null;
	previewParts: PreviewPartModule[];
	states: ScreenState[];
	handlerModules: string[];
	fixtureModules: string[];
	previewGlobals: PreviewGlobal[];
}

const ROUTE_TREE = "routeTree.gen.ts";

function fromSlotform(slotformDir: string, specifier: string): string {
	return specifier.startsWith(".") ? join(slotformDir, specifier) : specifier;
}

function screensModule(options: ScreensModuleOptions): string {
	const { slotformDir, routerContext } = options;
	const fixtures = join(slotformDir, options.fixtures);
	const plays = join(slotformDir, options.plays);
	const bindings = options.routerBindings.map(
		(binding, index) =>
			`import { ${binding.name} as bind${index} } from ${JSON.stringify(fromSlotform(slotformDir, binding.source))};`,
	);
	const modules = options.handlerModules.map(
		(source, index) =>
			`import handlers${index} from ${JSON.stringify(fromSlotform(slotformDir, source))};`,
	);
	const parts = options.previewParts.map(
		(part, index) =>
			`import part${index} from ${JSON.stringify(fromSlotform(slotformDir, part.source))};`,
	);
	const trees = options.fixtureModules.map(
		(source, index) =>
			`import tree${index} from ${JSON.stringify(fromSlotform(slotformDir, source))};`,
	);
	return [
		...options.entryImports.map(
			(source) =>
				`import ${JSON.stringify(fromSlotform(slotformDir, source))};`,
		),
		...bindings,
		...modules,
		...parts,
		...trees,
		`import { routeTree } from ${JSON.stringify(join(slotformDir, ROUTE_TREE))};`,
		existsSync(fixtures)
			? `import fixtures from ${JSON.stringify(fixtures)};`
			: "const fixtures = undefined;",
		existsSync(plays)
			? `import plays from ${JSON.stringify(plays)};`
			: "const plays = undefined;",
		"",
		"export { fixtures, plays, routeTree };",
		`export const parts = [${options.previewParts.map((part, index) => `part${index}(${JSON.stringify(part.options ?? null)})`).join(", ")}];`,
		`export const previewGlobals = ${JSON.stringify(options.previewGlobals)};`,
		`export const pluginFixtures = [${options.fixtureModules.map((_, index) => `tree${index}`).join(", ")}];`,
		`export const handlers = [${options.handlerModules.map((_, index) => `...handlers${index}`).join(", ")}];`,
		`export function bindRouter(router) { ${options.routerBindings.map((_, index) => `bind${index}(router);`).join(" ")} }`,
		routerContext
			? `export { ${routerContext.name} as useRouterContext } from ${JSON.stringify(fromSlotform(slotformDir, routerContext.source))};`
			: "export function useRouterContext() { return undefined; }",
		"",
	].join("\n");
}

export interface ScreensPluginOptions extends ScreensModuleOptions {
	routesDir: string;
}

const SCREENS = "virtual:slotform-screens";
const WORKER = "/mockServiceWorker.js";

function startOptimizer(server: ViteDevServer): void {
	void server.environments.client.depsOptimizer?.init();
}

function installed(specifier: string, root: string): boolean {
	try {
		const path = createRequire(join(root, "package.json")).resolve(specifier);
		return realpathSync(path).split(sep).includes("node_modules");
	} catch {
		return true;
	}
}

export function storybookHost(): Plugin {
	return { name: "slotform:storybook-host", configureServer: startOptimizer };
}

export function screensPlugin(options: ScreensPluginOptions): Plugin {
	const worker = createRequire(import.meta.url).resolve(
		"msw/mockServiceWorker.js",
	);

	return {
		name: "slotform:screens",
		config: (config) => ({
			optimizeDeps: {
				include: [
					...options.entryImports,
					...options.routerBindings.map((binding) => binding.source),
					...options.handlerModules,
					...options.fixtureModules,
				].filter(
					(specifier) =>
						/^[@a-z]/.test(specifier) &&
						installed(specifier, config.root ?? process.cwd()),
				),
			},
		}),
		resolveId(id) {
			return id === SCREENS ? `\0${id}` : undefined;
		},
		load(id) {
			return id === `\0${SCREENS}` ? screensModule(options) : undefined;
		},
		configureServer(server) {
			startOptimizer(server);
			const routes = resolve(options.slotformDir, options.routesDir);
			server.watcher.add(routes);
			let syncing = Promise.resolve();
			const sync = (file: string) => {
				if (!file.startsWith(routes)) return;
				syncing = syncing
					.then(() =>
						syncStories({
							root: join(options.slotformDir, ".."),
							routes,
							fixtures: resolve(options.slotformDir, options.fixtures),
							plays: resolve(options.slotformDir, options.plays),
							previewGlobals: options.previewGlobals,
							states: options.states,
						}),
					)
					.catch((error) => server.config.logger.error(String(error)));
			};
			for (const event of ["add", "change", "unlink"]) {
				server.watcher.on(event, sync);
			}
			server.middlewares.use(WORKER, (_request, response) => {
				response.setHeader("Content-Type", "text/javascript");
				response.end(readFileSync(worker));
			});
		},
	};
}
