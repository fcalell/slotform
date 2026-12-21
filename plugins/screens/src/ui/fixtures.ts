import type { RegisteredRouter } from "@tanstack/react-router";

export type Fixtures<TRouter> = {
	[K in keyof TRouter]?: TRouter[K] extends {
		readonly __brand: "Operation";
		readonly __input: infer I;
		readonly __output: infer O;
		readonly __stream: infer S;
	}
		? true extends S
			? (
					input: I,
				) => O | AsyncIterable<O extends readonly (infer C)[] ? C : never>
			: (input: I) => O | Promise<O>
		: TRouter[K] extends (input: never) => unknown
			? TRouter[K]
			: TRouter[K] extends Record<string, unknown>
				? Fixtures<TRouter[K]>
				: never;
};

type ParamValues = Record<string, string>;

type Trim<Name extends string> = Name extends `${infer Bare}}${string}`
	? Bare extends ""
		? "_splat"
		: Bare
	: Name extends ""
		? "_splat"
		: Name;
type ParamName<Rest extends string> = Rest extends `${infer Name}/${string}`
	? Trim<Name>
	: Trim<Rest>;
type NamesOf<Id extends string> = Id extends `${string}$${infer Rest}`
	? ParamName<Rest> | NamesOf<Rest>
	: never;

export type RouteId = string extends keyof RegisteredRouter["routesById"]
	? string
	: Extract<keyof RegisteredRouter["routesById"], `/${string}`>;

type Under<Root extends string, Id extends string> = Id extends
	| Root
	| `${Root}/${string}`
	? Id
	: never;

export type RouteParams<Id extends string = RouteId> = string extends Id
	? { [name: string]: string | ParamValues }
	: { [Name in NamesOf<Id>]?: string } & {
			[K in Id]?: { [Name in NamesOf<Under<K, Id>>]?: string };
		};

type ChannelFixtures<TSnapshots = Record<string, unknown>> = {
	[K in keyof TSnapshots]?: (params: ParamValues) => TSnapshots[K];
};

export interface ScreenFixtures<TRouter, TSnapshots = Record<string, unknown>> {
	procedures: Fixtures<TRouter>;
	params: RouteParams;
	search: string;
	channels: ChannelFixtures<TSnapshots>;
}

export function defineFixtures<TRouter, TSnapshots = Record<string, unknown>>(
	procedures: Fixtures<TRouter>,
	params: RouteParams = {},
	channels: ChannelFixtures<TSnapshots> = {},
	search = "",
): ScreenFixtures<TRouter, TSnapshots> {
	return { procedures, params, channels, search };
}
