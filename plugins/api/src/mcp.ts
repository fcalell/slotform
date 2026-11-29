import type { Procedure } from "./types.ts";

export type ProcedurePath<TRoutes, TPrefix extends string = ""> = {
	[K in keyof TRoutes & string]: TRoutes[K] extends Procedure<
		infer _TInput,
		infer _TOutput
	>
		? `${TPrefix}${K}`
		: TRoutes[K] extends Record<string, unknown>
			? ProcedurePath<TRoutes[K], `${TPrefix}${K}.`>
			: never;
}[keyof TRoutes & string];

export interface McpDefinition {
	instructions: string;
	tools: Partial<Record<string, string>>;
}

export function defineMcp<TRoutes>(definition: {
	instructions: string;
	tools: { [K in ProcedurePath<TRoutes>]?: string };
}): McpDefinition {
	return definition;
}
