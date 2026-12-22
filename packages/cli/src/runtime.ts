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
