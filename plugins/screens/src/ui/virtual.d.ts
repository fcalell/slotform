declare module "virtual:slotform-screens" {
	import type { AnyRoute } from "@tanstack/react-router";
	import type { RequestHandler, WebSocketHandler } from "msw";
	import type { PreviewGlobal } from "../types.ts";
	import type { ScreenFixtures } from "./fixtures.ts";
	import type { PreviewPart } from "./part.ts";
	import type { ScreenPlays } from "./plays.ts";

	export const routeTree: AnyRoute;
	export const fixtures: ScreenFixtures<never> | undefined;
	export const plays: ScreenPlays | undefined;
	export const pluginFixtures: unknown[];
	export const parts: PreviewPart[];
	export const previewGlobals: PreviewGlobal[];
	export const handlers: (RequestHandler | WebSocketHandler)[];
	export function bindRouter(router: unknown): void;
	export function useRouterContext(): object | undefined;
}

declare module "virtual:slotform-providers" {
	import type { ReactNode } from "react";

	const Providers: (props: { children: ReactNode }) => ReactNode;
	export default Providers;
}

declare module "virtual:slotform-schema" {
	import type { OperationDescriptor } from "@slotform/api/operation";

	export const SCHEMA: Readonly<Record<string, OperationDescriptor>>;
}
