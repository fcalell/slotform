declare module "virtual:slotform-screens" {
	import type { AnyRoute } from "@tanstack/react-router";
	import type { RequestHandler, WebSocketHandler } from "msw";
	import type { PreviewGlobal } from "../types.ts";
	import type { ScreenFixtures } from "./fixtures.ts";

	// The app's route tree.
	export const routeTree: AnyRoute;
	// The app's `src/app/fixtures.ts` default export; undefined without the file.
	export const fixtures: ScreenFixtures<never> | undefined;
	// The fixtures trees of the procedures the app's plugins own, one per module.
	export const pluginFixtures: unknown[];
	// The URL prefixes the worker owns.
	export const prefixes: string[];
	// The oRPC endpoint's prefix, one of `prefixes`.
	export const rpcPrefix: string;
	// The toolbar globals the app's plugins contribute.
	export const previewGlobals: PreviewGlobal[];
	// The handlers of the endpoints the app's plugins own.
	export const handlers: (RequestHandler | WebSocketHandler)[];
	// What the app's entry calls with its router.
	export function bindRouter(router: unknown): void;
}

declare module "virtual:slotform-providers" {
	import type { ReactNode } from "react";

	// The app's providers, composed by the web plugin.
	const Providers: (props: { children: ReactNode }) => ReactNode;
	export default Providers;
}

declare module "virtual:slotform-schema" {
	// Each procedure's kind by dotted path, from `.slotform/schema.ts`.
	export const SCHEMA: Readonly<
		Record<string, { readonly kind: "query" | "mutation" }>
	>;
}
