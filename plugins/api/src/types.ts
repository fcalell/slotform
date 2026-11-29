import type { Client } from "@orpc/client";

export interface Procedure<
	TInput = unknown,
	TOutput = unknown,
	TScope extends string = string,
> {
	readonly __brand: "Procedure";
	readonly __input: TInput;
	readonly __output: TOutput;
	readonly __scope: TScope;
}
export type Router = {
	[key: string]: Procedure<unknown, unknown> | Router;
};

type ClientCall<TInput, TOutput> = Client<
	Record<never, never>,
	TInput,
	TOutput,
	Error
>;

export type RouterClient<T> = {
	[K in keyof T]: T[K] extends Procedure<infer TIn, infer TOut>
		? ClientCall<TIn, TOut>
		: T[K] extends Record<string, unknown>
			? RouterClient<T[K]>
			: never;
};

type ScopeOptional<TIn, TScope extends string> = [TScope] extends [never]
	? TIn
	: TIn extends object
		? Omit<TIn, TScope> & Partial<Pick<TIn, TScope & keyof TIn>> extends infer R
			? Record<never, never> extends R
				? R | undefined
				: R
			: never
		: TIn;

export type ScopedRouterClient<T> = {
	[K in keyof T]: T[K] extends Procedure<infer TIn, infer TOut, infer TScope>
		? ClientCall<ScopeOptional<TIn, TScope>, TOut>
		: T[K] extends Record<string, unknown>
			? ScopedRouterClient<T[K]>
			: never;
};

export interface EnvValidation {
	minLength?: number;
	url?: boolean;
	devLocalhost?: boolean;
}

export interface EnvSpec {
	name: string;
	devDefault: string;
	validate?: EnvValidation;
}
