export interface RuntimePlugin<
	TName extends string = string,
	TDeps = object,
	TProvides = object,
	TRoutes extends Record<string, unknown> = Record<never, never>,
> {
	name: TName;
	dependsOn?: readonly string[];
	validateEnv?(env: unknown): void;
	readiness?(): readonly string[];
	context(env: unknown, upstream: TDeps): TProvides | Promise<TProvides>;
	/** What a query's handler gets in place of this plugin's part of the context, so that it cannot write. */
	reading?(provided: TProvides): Partial<TProvides>;
	routes?(operations: unknown): TRoutes;
	/** The requests this plugin answers itself: each path under `paths`, after the app's middleware. Contribute each path to `api.slots.routePrefixes` too, or the server and the web client's fallback keep it from the worker. Two plugins never serve one path. */
	serve?: {
		readonly paths: readonly string[];
		fetch(
			request: Request,
			env: unknown,
			upstream: TDeps & TProvides,
		): Response | Promise<Response>;
	};
}

type KeyOf<T> = T extends object ? keyof T : never;

type ValueAt<T, K> = T extends object
	? K extends keyof T
		? T[K]
		: never
	: never;

/** The options `I` a caller wrote, with each key that no form of `T` has made an error: `<const I extends T>(options: I & KnownKeys<I, T>)` keeps what was inferred and still refuses a misspelled key, which TypeScript lets pass where the type is inferred. */
export type KnownKeys<I, T> = unknown extends T
	? I
	: I extends (...args: never[]) => unknown
		? I
		: I extends readonly unknown[]
			? {
					[K in keyof I]: KnownKeys<
						I[K],
						Extract<T, readonly unknown[]>[number]
					>;
				}
			: I extends object
				? {
						[K in keyof I]: K extends KeyOf<T>
							? KnownKeys<I[K], ValueAt<T, K>>
							: never;
					}
				: I;
