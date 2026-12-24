import type { TsImportSpec } from "@slotform/cli/ast";
import type { NamedImport, RouterOptions } from "@slotform/react";
import type { ViteConfigValues } from "@slotform/vite/node";
import type { ScreenState } from "./ui/answers.ts";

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
	previewParts: PreviewPartModule[];
	states: ScreenState[];
	handlerModules: string[];
	fixtureModules: string[];
	previewGlobals: PreviewGlobal[];
}

/** A module whose default export makes a preview part (`PreviewPartFactory` from `@slotform/screens/part`), and the JSON options it is called with. */
export interface PreviewPartModule {
	source: string;
	options: unknown;
}

export interface OperationAnswers {
	prefixes: string[];
	rpcPrefix: string;
}

export type ServeEnv = (serve: { url: string }) => Record<string, string>;

export interface ServeRun {
	cwd: string;
	dir: string;
	state: string;
	client: string | null;
	port: number;
	url: string;
	/** Whether the app's own entry starts the server, with what it brings itself. */
	entry: boolean;
	env: Record<string, string>;
	controls: string[];
	watch: boolean;
	ending: AbortController;
}

/** What a step made outside the serve's folder (a scratch database): removed once the serve's servers stopped, or named in the output of a serve that keeps its data. */
export interface ServeLeftover {
	label: string;
	remove(): Promise<void>;
}

/** One thing a serve does before its server starts; what `run` returns, it leaves outside the serve's folder. */
export interface ServeStep {
	name: string;
	run(serve: ServeRun): Promise<ServeLeftover | undefined>;
}

export interface ServeTarget {
	name: string;
	start(serve: ServeRun): Promise<() => Promise<void>>;
}
