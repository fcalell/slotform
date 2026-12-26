declare const io: unique symbol;

/** A mutation as the client binds it, `api.requests.submit.mutation()`: what `useMutation` and an act's `send` send. Its options belong to the binding. */
export interface Mutation<I = never, O = unknown> {
	readonly kind: "mutation";
	/** The operation's dotted name. */
	readonly path: string;
	readonly options: object;
	readonly [io]?: (input: I) => O;
}

/** A mutation bound to its input for an act's `send`: `sent(api.keys.revoke.mutation(), { id })`. */
export function sent<M extends Mutation>(
	mutation: M,
	...input: M extends Mutation<infer I, unknown>
		? undefined extends I
			? [input?: I]
			: [input: I]
		: never
): { readonly mutation: M; readonly input: unknown } {
	return { mutation, input: input[0] };
}

/** What the mutation takes. */
export type InputOf<M extends Mutation> =
	M extends Mutation<infer I, unknown> ? NonNullable<I> : never;

/** What the mutation answers. */
export type OutputOf<M extends Mutation> =
	M extends Mutation<never, infer O> ? O : never;
