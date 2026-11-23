import type { TsImportSpec } from "@slotform/cli/ast";
import type { RouterOptions } from "@slotform/react";
import type { ViteConfigValues } from "@slotform/vite/node";

// One toolbar global a plugin pins on the document root before a story's first paint.
// Toolbar globals: docs/architecture/slot-catalog.md, "`screens.slots.*` (the `screens` plugin)".
export interface PreviewGlobal {
	// The key in Storybook's globals.
	name: string;
	// The toolbar's label.
	title: string;
	// The values the toolbar offers.
	values: string[];
	// The value a story opens with; one of `values`.
	default: string;
	// The values `slotform screens test` checks every screen in, each a story named
	// for it; only `default` when absent.
	checked?: string[];
	// `byViewport`: docs/architecture/plugins/screens.md, "Toolbar globals".
	byViewport?: boolean;
	// How the chosen value reaches the root: `attribute` sets it, `classes` adds
	// the class named for the value (a value with no entry adds none) and removes
	// the others.
	apply: { attribute: string } | { classes: Record<string, string> };
}

// The resolved slot values the screens host's Vite config renders from: vite's
// own inputs, and what the entry holds that a story renders with.
export interface ScreensConfigValues extends ViteConfigValues {
	// The routes directory, relative to the project root.
	routesDir: string;
	// The options of the router plugin the app's config runs, which the host runs
	// with its own changes.
	routerOptions: RouterOptions;
	// The entry's imports: its side-effect ones (the stylesheet) are the stories'.
	entryImports: TsImportSpec[];
	// The entry's calls with its router, as named imports.
	routerBindings: TsImportSpec[];
	// The URL prefixes the worker owns.
	prefixes: string[];
	// The oRPC endpoint's prefix, one of `prefixes`; the others answer as JSON.
	rpcPrefix: string;
	// Modules whose default export is the MSW handlers of endpoints a plugin
	// owns, answered beside the app's procedures.
	handlerModules: string[];
	// Modules whose default export is a fixtures tree for the procedures a
	// plugin owns, answered after the app's own.
	fixtureModules: string[];
	// The toolbar globals the plugins contribute.
	previewGlobals: PreviewGlobal[];
}

// A `serveEnv` contribution: the variables it adds to the run's environment, from
// the origin the app is served at.
export type ServeEnv = (serve: { url: string }) => Record<string, string>;

// One `slotform screens serve` run as a target, a step or an env contribution
// sees it.
export interface ServeRun {
	cwd: string;
	// The run's scratch directory in the OS tmp dir: its database, its logs,
	// its `serve.json`. Deleted when the run ends.
	dir: string;
	// Under `dir`, where a target keeps the state its runtime persists.
	state: string;
	// The web client's build, under `dir`; null without a web client.
	client: string | null;
	port: number;
	// The origin the app is served at.
	url: string;
	// The environment the server runs with, which the env contributions and the
	// steps add to.
	env: Record<string, string>;
	// The modules whose default export is an `ExtraControls` (`serveControls`),
	// which the target's served worker is wrapped with, in this order.
	controls: string[];
}

// A step that makes the scratch state: the database migrated and seeded.
export interface ServeStep {
	name: string;
	run(serve: ServeRun): Promise<void>;
}

// A deploy target's server: start it on `serve.port`, resolve once it answers,
// and give back what stops it.
export interface ServeTarget {
	name: string;
	start(serve: ServeRun): Promise<() => Promise<void>>;
}
