import { existsSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve, sep } from "node:path";
import type { Plugin, ViteDevServer } from "vite";
import type { PreviewGlobal } from "../types.ts";
import { syncStories } from "./stories.ts";

export interface ScreensModuleOptions {
	// The generated `.slotform` directory, absolute.
	slotformDir: string;
	// The app's fixtures module, relative to `slotformDir`; absent files are fine.
	fixtures: string;
	// The entry's side-effect imports (the stylesheet), as the entry writes them.
	entryImports: string[];
	// The functions the entry calls with its router.
	routerBindings: Array<{ source: string; name: string }>;
	// The URL prefixes the worker owns: each is answered from the fixtures.
	prefixes: string[];
	// The oRPC endpoint's prefix, one of `prefixes`; the others answer as JSON.
	rpcPrefix: string;
	// Modules whose default export is the handlers of endpoints a plugin owns.
	handlerModules: string[];
	// Modules whose default export is a fixtures tree for the procedures a
	// plugin owns, answered after the app's.
	fixtureModules: string[];
	// The toolbar globals the plugins contribute.
	previewGlobals: PreviewGlobal[];
}

// The route tree the router plugin writes, beside the generated config.
const ROUTE_TREE = "routeTree.gen.ts";

// A specifier the entry wrote relative to `.slotform/` as an absolute path, any
// other as it is.
function fromSlotform(slotformDir: string, specifier: string): string {
	return specifier.startsWith(".") ? join(slotformDir, specifier) : specifier;
}

// `virtual:slotform-screens`: what the entry holds that a story renders with,
// the app's route tree, its fixtures and the handlers of the endpoints its
// plugins own.
function screensModule(options: ScreensModuleOptions): string {
	const { slotformDir } = options;
	const fixtures = join(slotformDir, options.fixtures);
	const bindings = options.routerBindings.map(
		(binding, index) =>
			`import { ${binding.name} as bind${index} } from ${JSON.stringify(fromSlotform(slotformDir, binding.source))};`,
	);
	const modules = options.handlerModules.map(
		(source, index) =>
			`import handlers${index} from ${JSON.stringify(fromSlotform(slotformDir, source))};`,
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
		...trees,
		`import { routeTree } from ${JSON.stringify(join(slotformDir, ROUTE_TREE))};`,
		existsSync(fixtures)
			? `import fixtures from ${JSON.stringify(fixtures)};`
			: "const fixtures = undefined;",
		"",
		"export { fixtures, routeTree };",
		`export const prefixes = ${JSON.stringify(options.prefixes)};`,
		`export const rpcPrefix = ${JSON.stringify(options.rpcPrefix)};`,
		`export const previewGlobals = ${JSON.stringify(options.previewGlobals)};`,
		`export const pluginFixtures = [${options.fixtureModules.map((_, index) => `tree${index}`).join(", ")}];`,
		`export const handlers = [${options.handlerModules.map((_, index) => `...handlers${index}`).join(", ")}];`,
		`export function bindRouter(router) { ${options.routerBindings.map((_, index) => `bind${index}(router);`).join(" ")} }`,
		"",
	].join("\n");
}

export interface ScreensPluginOptions extends ScreensModuleOptions {
	// The routes directory, relative to `slotformDir`.
	routesDir: string;
}

const SCREENS = "virtual:slotform-screens";
const WORKER = "/mockServiceWorker.js";

// Why the optimizer is started here: docs/architecture/plugins/screens.md, "Vite plugin".
function startOptimizer(server: ViteDevServer): void {
	void server.environments.client.depsOptimizer?.init();
}

// Installed and linked packages: docs/architecture/plugins/screens.md, "Vite plugin".
function installed(specifier: string, root: string): boolean {
	try {
		const path = createRequire(join(root, "package.json")).resolve(specifier);
		return realpathSync(path).split(sep).includes("node_modules");
	} catch {
		return true;
	}
}

// The Vite plugin every Storybook host over the app's config runs: it starts
// the dependency optimizer. A host that draws routes runs `screensPlugin`
// instead, which does this too.
export function storybookHost(): Plugin {
	return { name: "slotform:storybook-host", configureServer: startOptimizer };
}

// The screens host's Vite plugin: docs/architecture/plugins/screens.md, "Vite plugin".
export function screensPlugin(options: ScreensPluginOptions): Plugin {
	// From this package, beside the `msw` the preview imports: the worker file
	// and the library are one copy.
	const worker = createRequire(import.meta.url).resolve(
		"msw/mockServiceWorker.js",
	);

	return {
		name: "slotform:screens",
		// The optimizer's scan cannot see the virtual module's imports, so each
		// installed one would be found when the first page loads and reload it:
		// they are bundled at start.
		config: (config) => ({
			optimizeDeps: {
				include: [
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
			// Vite's root is `.slotform/` and its watcher sees files under it and the
			// modules it loaded, so a route file added outside it would never reach
			// the router plugin, which regenerates the route tree on that event.
			const routes = resolve(options.slotformDir, options.routesDir);
			server.watcher.add(routes);
			// A new route file is a story file, and a deleted one's goes. A file is
			// also read once it changes: the router plugin fills a new file in with
			// its `createFileRoute` after it appears. One sync at a time, so two
			// events never write the folder together.
			let syncing = Promise.resolve();
			const sync = (file: string) => {
				if (!file.startsWith(routes)) return;
				syncing = syncing
					.then(() =>
						syncStories({
							root: join(options.slotformDir, ".."),
							routes,
							fixtures: resolve(options.slotformDir, options.fixtures),
							previewGlobals: options.previewGlobals,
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
