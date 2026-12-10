import type { TsImportSpec } from "@slotform/cli/ast";
import type { NamedImport, RouterOptions } from "@slotform/react";
import type { ViteConfigValues } from "@slotform/vite/node";

export interface PreviewGlobal {
	name: string;
	title: string;
	values: string[];
	default: string;
	checked?: string[];
	byViewport?: boolean;
	apply: { attribute: string } | { classes: Record<string, string> };
}

export interface ScreensConfigValues extends ViteConfigValues {
	routesDir: string;
	routerOptions: RouterOptions;
	entryImports: TsImportSpec[];
	routerBindings: TsImportSpec[];
	routerContext: NamedImport | null;
	prefixes: string[];
	rpcPrefix: string;
	handlerModules: string[];
	fixtureModules: string[];
	previewGlobals: PreviewGlobal[];
}

export type ServeEnv = (serve: { url: string }) => Record<string, string>;

export interface ServeRun {
	cwd: string;
	dir: string;
	state: string;
	client: string | null;
	port: number;
	url: string;
	env: Record<string, string>;
	controls: string[];
	watch: boolean;
	ending: AbortController;
}

export interface ServeStep {
	name: string;
	run(serve: ServeRun): Promise<void>;
}

export interface ServeTarget {
	name: string;
	start(serve: ServeRun): Promise<() => Promise<void>>;
}
