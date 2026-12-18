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
	routes?(operations: unknown): TRoutes;
	fetch?(
		request: Request,
		env: unknown,
		upstream: TDeps & TProvides,
	): Response | null | undefined | Promise<Response | null | undefined>;
}
