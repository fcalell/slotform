import type { Client } from "@orpc/client";
import type {
	Exposure,
	OperationKind,
	Paging,
	StreamChunk,
	StreamPosition,
} from "./operation.ts";

/** A query or mutation as `query(...)` or `mutation(...)` defines it: its client input, result, scope key, kind, decision, exposure, paging and whether it streams, as types. A stream's result is its chunks in order. */
export interface Operation<
	TInput = unknown,
	TOutput = unknown,
	TScope extends string = string,
	TKind extends OperationKind = OperationKind,
	TDecision = unknown,
	TExpose extends Exposure = Exposure,
	TPaging extends Paging | null = Paging | null,
	TStream extends boolean = boolean,
> {
	readonly __brand: "Operation";
	readonly __input: TInput;
	readonly __output: TOutput;
	readonly __scope: TScope;
	readonly __kind: TKind;
	readonly __decision: TDecision;
	readonly __expose: TExpose;
	readonly __paging: TPaging;
	readonly __stream: TStream;
}

/** One chunk of a stream's result. */
export type Chunk<TOutput> = TOutput extends readonly (infer C)[] ? C : never;

/** What a client call of an operation answers: its result, or for a stream an iterator of its chunks, each at its position, which stops when the call's signal aborts or `return()` is called. */
export type Answered<TOperation> =
	TOperation extends Operation<
		unknown,
		infer TOut,
		string,
		OperationKind,
		unknown,
		Exposure,
		Paging | null,
		infer TStream
	>
		? true extends TStream
			? AsyncIteratorObject<StreamChunk<Chunk<TOut>>, unknown, void>
			: TOut
		: never;

export type Router = {
	[key: string]: Operation | Router;
};

/** What one client call carries beside its input: the id of the logical submission a mutation's call belongs to, the same on every retry of it, `revised`, which hears the target's revision a mutation declaring `revisionField` left, and `resume`, the position a stream's call continues after. */
export interface CallContext {
	submission?: string;
	revised?: (revision: string) => void;
	resume?: StreamPosition;
}

type ClientCall<TInput, TOutput> = Client<CallContext, TInput, TOutput, Error>;

/** The part of a router the client reaches: every operation exposed to it, and every namespace that holds one. */
export type ClientExposed<T> = {
	[K in keyof T as T[K] extends Operation
		? T[K]["__expose"] extends { client: true }
			? K
			: never
		: T[K] extends Record<string, unknown>
			? keyof ClientExposed<T[K]> extends never
				? never
				: K
			: never]: T[K];
};

export type RouterClient<T> = {
	[K in keyof ClientExposed<T>]: T[K] extends Operation<infer TIn>
		? ClientCall<TIn, Answered<T[K]>>
		: T[K] extends Record<string, unknown>
			? RouterClient<T[K]>
			: never;
};

/** A scoped operation's client input: the scope key optional, since the client fills it from the route's scope. */
export type ScopeOptional<TIn, TScope extends string> = [TScope] extends [never]
	? TIn
	: TIn extends object
		? Omit<TIn, TScope> & Partial<Pick<TIn, TScope & keyof TIn>> extends infer R
			? Record<never, never> extends R
				? R | undefined
				: R
			: never
		: TIn;

export type ScopedRouterClient<T> = {
	[K in keyof ClientExposed<T>]: T[K] extends Operation<
		infer TIn,
		unknown,
		infer TScope
	>
		? ClientCall<ScopeOptional<TIn, TScope>, Answered<T[K]>>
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
