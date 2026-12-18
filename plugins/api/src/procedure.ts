import { ORPCError, os } from "@orpc/server";
import { z } from "zod";
import { DEFAULT_LIMIT, LIMIT_CEILING, MAX_LIMIT } from "./lib/limits.ts";
import type { Procedure } from "./types.ts";
import {
	ENTITY_NAME_RE,
	SLOTFORM_READS_HEADER,
	SLOTFORM_WRITES_HEADER,
} from "./wire.ts";

export {
	ORG_RULES_PATH,
	SCOPE_ROUTES_PATH,
	SLOTFORM_READS_HEADER,
	SLOTFORM_WRITES_HEADER,
} from "./wire.ts";

function scopeWords(name: string): string {
	return name
		.replace(/([a-z0-9])([A-Z])/g, "$1 $2")
		.replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
		.split(/[\s_-]+/)
		.filter(Boolean)
		.join(" ")
		.toLowerCase();
}

/** The sentence a `FORBIDDEN` answers when the member's role lacks the action and the caller gives none of its own. */
export const ROLE_REFUSAL = "Your role cannot do this";

const SIGN_IN_AGAIN = "Sign in again to go on";

/** The refusal a scoped call answers when the scope's row is missing or not visible: `NOT_FOUND`, "No such <scope>" with the scope's name in plain words (`lineItem` reads "No such line item"). */
export function noSuch(scope: {
	name: string;
}): ORPCError<"NOT_FOUND", unknown> {
	return new ORPCError("NOT_FOUND", {
		message: `No such ${scopeWords(scope.name)}`,
	});
}

type Promisable<T> = T | Promise<T>;
type DefaultStatements = Record<string, readonly string[]>;

interface HandlerOptions<TContext, TInput> {
	input: TInput;
	context: TContext;
}

export type Middleware<
	TContext extends Record<string, unknown>,
	TExtra extends Record<string, unknown>,
> = (opts: { context: TContext; input: unknown }) => Promisable<TExtra>;

type Rbac<TStatements extends DefaultStatements> = {
	[R in keyof TStatements & string]: readonly [
		R,
		readonly [TStatements[R][number], ...TStatements[R][number][]],
	];
}[keyof TStatements & string];

type Can<TStatements extends DefaultStatements> = {
	[R in keyof TStatements & string]: readonly [TStatements[R][number], R];
}[keyof TStatements & string];

interface BaseOptions<TEntity extends string = string> {
	rateLimit?: RateLimitKind | readonly RateLimitKind[];
	paginated?: boolean | "window";
	maxLimit?: number;
	sort?: readonly [string, ...string[]];
	reads?: readonly TEntity[];
	writes?: readonly TEntity[];
}

export interface ScopeLike<TName extends string = string, TContext = unknown> {
	readonly name: TName;
	readonly __context?: TContext;
}

interface PublicOptions<TEntity extends string = string>
	extends BaseOptions<TEntity> {
	auth?: false;
	scope?: never;
	rbac?: never;
	can?: never;
}

interface AuthOnlyOptions<TEntity extends string = string>
	extends BaseOptions<TEntity> {
	auth: true;
	scope?: never;
	rbac?: never;
	can?: never;
}

interface ScopedOptions<
	TStatements extends DefaultStatements,
	TEntity extends string = string,
> extends BaseOptions<TEntity> {
	auth: true;
	scope: ScopeLike;
	rbac?: Rbac<TStatements>;
	can?: Can<TStatements>;
}

export type ProcedureConfig<
	TStatements extends DefaultStatements = DefaultStatements,
	TEntity extends string = string,
> =
	| PublicOptions<TEntity>
	| AuthOnlyOptions<TEntity>
	| ScopedOptions<TStatements, TEntity>;

export interface RateLimitBinding {
	limit(options: { key: string }): Promise<{ success: boolean }>;
}

export type RateLimitKind = "ip" | "email";

type InferAuthContext<TContext> = TContext extends {
	auth: {
		$Infer: {
			Session: {
				user: infer U extends Record<string, unknown>;
				session: infer S extends Record<string, unknown>;
			};
		};
	};
}
	? { user: U; session: S }
	: {
			user: { id: string; [key: string]: unknown };
			session: { id: string; [key: string]: unknown };
		};

type ResolvedContext<O, TBase extends Record<string, unknown>> = TBase &
	(O extends { auth: true } ? InferAuthContext<TBase> : unknown) &
	(O extends { scope: ScopeLike<string, infer C> } ? C : unknown);

interface Sides<TClient, THandler, TScope extends string = never> {
	client: TClient;
	handler: THandler;
	scope: TScope;
}

type AnySides = Sides<unknown, unknown, string>;

type ScopeKey<O> = O extends { scope: ScopeLike<infer N> } ? `${N}Id` : never;

type ScopeInput<O> = { [K in ScopeKey<O>]: string };

type SortSide<O> = O extends { sort: readonly (infer C extends string)[] }
	? { sort?: { column: C; direction: "asc" | "desc" } }
	: unknown;

type PageInput<O> = O extends { paginated: "window" }
	? Sides<
			{ offset?: number; limit?: number } & SortSide<O>,
			{ offset: number; limit: number } & SortSide<O>
		>
	: O extends { paginated: true }
		? Sides<
				{ cursor?: string; limit?: number } & SortSide<O>,
				{ cursor?: string; limit: number } & SortSide<O>
			>
		: Sides<unknown, unknown>;

type IsPaginated = { paginated: true } | { paginated: "window" };

type InputAdditions<O> = O extends { scope: ScopeLike } | IsPaginated
	? Sides<
			ScopeInput<O> & PageInput<O>["client"],
			ScopeInput<O> & PageInput<O>["handler"],
			ScopeKey<O>
		>
	: Sides<undefined, undefined>;

type IsEmptyObject<T> = [T] extends [Record<string, never>]
	? [Record<string, never>] extends [T]
		? true
		: false
	: false;

type MergeSide<TBaseSide, TSchemaSide> = TBaseSide extends undefined
	? TSchemaSide
	: IsEmptyObject<TSchemaSide> extends true
		? TBaseSide
		: TSchemaSide & TBaseSide;

type MergedInput<
	TBaseInput extends AnySides,
	TSchema extends z.ZodType,
> = Sides<
	MergeSide<TBaseInput["client"], z.input<TSchema>>,
	MergeSide<TBaseInput["handler"], z.output<TSchema>>,
	TBaseInput["scope"]
>;

type OutputSides<TSchema extends z.ZodType> = Sides<
	z.output<TSchema>,
	z.input<TSchema>
>;

type TerminalName = "handler" | "query" | "mutation";

type Terminals<TContext, TInput extends AnySides> = Record<
	TerminalName,
	<TOutput>(
		fn: (
			opts: HandlerOptions<TContext, TInput["handler"]>,
		) => Promisable<TOutput>,
	) => Procedure<TInput["client"], TOutput, TInput["scope"]>
>;

type OutputTerminals<
	TContext,
	TInput extends AnySides,
	TOutput extends AnySides,
> = Record<
	TerminalName,
	(
		fn: (
			opts: HandlerOptions<TContext, TInput["handler"]>,
		) => Promisable<TOutput["handler"]>,
	) => Procedure<TInput["client"], TOutput["client"], TInput["scope"]>
>;

interface ProcedureWithInput<TContext, TInput extends AnySides>
	extends Terminals<TContext, TInput> {
	output<TSchema extends z.ZodType>(
		schema: TSchema,
	): OutputTerminals<TContext, TInput, OutputSides<TSchema>>;
}

interface ProcedureWithOutput<
	TContext,
	TBaseInput extends AnySides,
	TOutput extends AnySides,
> extends OutputTerminals<TContext, TBaseInput, TOutput> {
	input<TSchema extends z.ZodType>(
		schema: TSchema,
	): OutputTerminals<TContext, MergedInput<TBaseInput, TSchema>, TOutput>;
}

export interface ProcedureBuilder<
	TContext extends Record<string, unknown>,
	TBaseInput extends AnySides,
> extends Terminals<TContext, TBaseInput> {
	use<TExtra extends Record<string, unknown>>(
		middleware: Middleware<TContext, TExtra>,
	): ProcedureBuilder<TContext & TExtra, TBaseInput>;

	input<TSchema extends z.ZodType>(
		schema: TSchema,
	): ProcedureWithInput<TContext, MergedInput<TBaseInput, TSchema>>;

	output<TSchema extends z.ZodType>(
		schema: TSchema,
	): ProcedureWithOutput<TContext, TBaseInput, OutputSides<TSchema>>;
}

export type ProcedureFactory<
	TBase extends Record<string, unknown>,
	TStatements extends DefaultStatements,
	TEntity extends string = string,
> = <
	const O extends ProcedureConfig<
		TStatements,
		TEntity
	> = PublicOptions<TEntity>,
>(
	config?: O,
) => ProcedureBuilder<ResolvedContext<O, TBase>, InputAdditions<O>>;

function credentialRefusal(error: unknown): ORPCError<string, unknown> | null {
	if (typeof error !== "object" || error === null) return null;
	const { statusCode, body } = error as {
		statusCode?: unknown;
		body?: { message?: unknown } | null;
	};
	const message =
		typeof body?.message === "string" ? body.message : SIGN_IN_AGAIN;
	if (statusCode === 401 || statusCode === 403) {
		return new ORPCError("UNAUTHORIZED", { message });
	}
	if (statusCode === 429) {
		return new ORPCError("TOO_MANY_REQUESTS", { message });
	}
	return null;
}

function createAuthMiddleware() {
	return async ({
		context,
		next,
	}: {
		context: {
			reqHeaders: Headers;
			_caller?: { user: unknown; session: unknown };
			auth: {
				api: {
					getSession: (opts: {
						headers: Headers;
						query: { disableCookieCache: true };
					}) => Promise<{ user: unknown; session: unknown } | null>;
				};
			};
		};
		next: (opts: { context: unknown }) => Promise<unknown>;
	}) => {
		if (context._caller) {
			return next({
				context: {
					user: context._caller.user,
					session: context._caller.session,
				},
			});
		}
		let sessionData: { user: unknown; session: unknown } | null;
		try {
			sessionData = await context.auth.api.getSession({
				headers: context.reqHeaders,
				query: { disableCookieCache: true },
			});
		} catch (error) {
			throw credentialRefusal(error) ?? error;
		}

		if (!sessionData?.session || !sessionData?.user) {
			throw new ORPCError("UNAUTHORIZED", {
				message: SIGN_IN_AGAIN,
			});
		}

		return next({
			context: {
				user: sessionData.user,
				session: sessionData.session,
			},
		});
	};
}

type TenancyContext = {
	tenancy: {
		resolve(
			scope: ScopeLike,
			id: string,
			userId: string,
		): Promise<Record<string, unknown> | null>;
		can(role: string, permissions: Record<string, readonly string[]>): boolean;
	};
};

function scopeInputKey(scope: ScopeLike): string {
	return `${scope.name}Id`;
}

function createScopeMiddleware(scope: ScopeLike) {
	const key = scopeInputKey(scope);
	return async (
		{
			context,
			next,
		}: {
			context: { user: { id: string } } & TenancyContext;
			next: (opts: { context: unknown }) => Promise<unknown>;
		},
		input: unknown,
	) => {
		const id = (input as Record<string, unknown>)[key];
		const resolved =
			typeof id === "string"
				? await context.tenancy.resolve(scope, id, context.user.id)
				: null;
		if (!resolved) {
			throw noSuch(scope);
		}
		return next({ context: resolved });
	};
}

function createPermissionMiddleware(resource: string, actions: string[]) {
	return async ({
		context,
		next,
	}: {
		context: { member: { role: string } } & TenancyContext;
		next: (opts: { context: unknown }) => Promise<unknown>;
	}) => {
		if (!context.tenancy.can(context.member.role, { [resource]: actions })) {
			throw new ORPCError("FORBIDDEN", {
				message: ROLE_REFUSAL,
			});
		}
		return next({ context: {} });
	};
}

type KeyExtractor = (
	context: { reqHeaders: Headers },
	input: unknown,
) => string;

export function extractIp(headers: Headers): string {
	const cfIp = headers.get("CF-Connecting-IP");
	if (cfIp) return cfIp;
	const fwd = headers.get("X-Forwarded-For");
	if (fwd) {
		const first = fwd.split(",")[0]?.trim();
		if (first) return first;
	}
	return "unknown";
}

function extractEmail(input: unknown): string {
	if (
		input === null ||
		typeof input !== "object" ||
		!("email" in input) ||
		typeof (input as { email: unknown }).email !== "string" ||
		(input as { email: string }).email.length === 0
	) {
		throw new ORPCError("BAD_REQUEST", {
			message:
				'rateLimit: "email" requires the procedure input to include a non-empty `email: string` field',
		});
	}
	return (input as { email: string }).email.toLowerCase();
}

const KEY_EXTRACTORS: Record<RateLimitKind, KeyExtractor> = {
	ip: (context) => extractIp(context.reqHeaders),
	email: (_, input) => extractEmail(input),
};

function createRateLimitMiddleware(kind: RateLimitKind) {
	return async (
		{
			context,
			next,
		}: {
			context: {
				reqHeaders: Headers;
				_rateLimiter?: { ip?: RateLimitBinding; email?: RateLimitBinding };
				_devMode?: boolean;
			};
			next: (opts: { context: unknown }) => Promise<unknown>;
		},
		input: unknown,
	) => {
		const limiter = context._rateLimiter?.[kind];
		const isDev = context._devMode ?? false;

		if (isDev) return next({ context: {} });

		if (!limiter) {
			console.error(
				`[api] Procedure requires rate limiting ("${kind}") but no ${kind} rate limiter is bound to the worker context. ` +
					`Ensure the auth plugin is configured with a rateLimiter binding, or inject { _rateLimiter: { ${kind}: binding } } via .use() when constructing the worker.`,
			);
			throw new ORPCError("INTERNAL_SERVER_ERROR", {
				message: "Server configuration error",
			});
		}

		const key = KEY_EXTRACTORS[kind](context, input);
		const result = await limiter.limit({ key });
		if (!result.success) {
			throw new ORPCError("TOO_MANY_REQUESTS", {
				message: "Rate limit exceeded. Please try again later.",
			});
		}

		return next({ context: {} });
	};
}

function createErrorLoggingMiddleware(): OrpcMiddlewareFn {
	return async ({ next }, _input) => {
		try {
			return await next({ context: {} });
		} catch (error) {
			if (!(error instanceof ORPCError)) {
				console.error("[api] Unexpected procedure error:", error);
			}
			throw error;
		}
	};
}

function assertValidEntityNames(
	kind: "reads" | "writes",
	entities: readonly string[],
): void {
	for (const name of entities) {
		if (!ENTITY_NAME_RE.test(name)) {
			throw new Error(
				`procedure(): invalid entity name "${name}" in \`${kind}\` -- entity names become ` +
					"comma-joined Headers values (x-slotform-reads/x-slotform-writes) and may only contain " +
					'letters, digits, "_", ".", and "-". Rename the entity.',
			);
		}
	}
}

function createEntityHeadersMiddleware(
	reads: readonly string[],
	writes: readonly string[],
): OrpcMiddlewareFn<{ resHeaders: Headers }> {
	return async ({ context, next }, _input) => {
		const result = await next({ context: {} });
		if (reads.length > 0) {
			context.resHeaders.set(SLOTFORM_READS_HEADER, reads.join(","));
		}
		if (writes.length > 0) {
			context.resHeaders.set(SLOTFORM_WRITES_HEADER, writes.join(","));
		}
		return result;
	};
}

function pageShape(opts: BaseOptions): z.ZodRawShape {
	const max = opts.maxLimit ?? MAX_LIMIT;
	if (!Number.isInteger(max) || max < 1 || max > LIMIT_CEILING) {
		throw new Error(
			`procedure(): \`maxLimit\` is a whole number from 1 to ${LIMIT_CEILING}, got ${max}`,
		);
	}
	return {
		...(opts.paginated === "window"
			? { offset: z.number().int().min(0).default(0) }
			: { cursor: z.string().optional() }),
		limit: z
			.number()
			.int()
			.min(1)
			.max(max)
			.default(Math.min(DEFAULT_LIMIT, max)),
		...(opts.sort
			? {
					sort: z
						.object({
							column: z.enum(opts.sort),
							direction: z.enum(["asc", "desc"]),
						})
						.optional(),
				}
			: {}),
	};
}

function toOrpcMiddleware<
	TIn extends Record<string, unknown>,
	TExtra extends Record<string, unknown>,
>(mw: Middleware<TIn, TExtra>) {
	return async (
		{
			context,
			next,
		}: {
			context: TIn;
			next: (opts: { context: unknown }) => Promise<unknown>;
		},
		input: unknown,
	) => {
		const extra = await mw({ context, input });
		return next({ context: { ...context, ...extra } });
	};
}

function normalizeRateLimits(
	rateLimit: RateLimitKind | readonly RateLimitKind[] | undefined,
): readonly RateLimitKind[] {
	if (!rateLimit) return [];
	return Array.isArray(rateLimit) ? rateLimit : [rateLimit as RateLimitKind];
}

type OrpcNext = (opts: { context: unknown }) => Promise<unknown>;

type OrpcMiddlewareFn<
	TCtx extends Record<string, unknown> = Record<string, unknown>,
> = (
	opts: { context: TCtx; next: OrpcNext },
	input: unknown,
) => Promise<unknown>;

type OrpcHandlerFn = (opts: {
	context: Record<string, unknown>;
	input: unknown;
}) => unknown;

interface OrpcChain {
	use<TCtx extends Record<string, unknown>>(
		middleware: OrpcMiddlewareFn<TCtx>,
	): OrpcChain;
	input(schema: z.ZodType): OrpcChain;
	output(schema: z.ZodType): OrpcChain;
	handler(fn: OrpcHandlerFn): OrpcTerminal;
}

interface OrpcTerminal {
	readonly "~orpc": unknown;
	meta(meta: Record<string, unknown>): OrpcTerminal;
	route(route: { method: "GET" }): OrpcTerminal;
}

type ProcedureKind = "query" | "mutation";

function stamp(
	terminal: OrpcTerminal,
	kind: ProcedureKind,
	scope: string | null,
): OrpcTerminal {
	const stamped = terminal.meta({ kind, ...(scope ? { scope } : {}) });
	return kind === "query" ? stamped.route({ method: "GET" }) : stamped;
}

interface BuilderState {
	chain: OrpcChain;
	baseShape: z.ZodRawShape | null;
	scope: string | null;
}

function extendObject(
	baseShape: z.ZodRawShape,
	schema: z.ZodObject,
): z.ZodObject {
	for (const key of Object.keys(baseShape)) {
		if (key in schema.shape) {
			throw new Error(
				`procedure(): the input schema declares \`${key}\`, a key the procedure's \`scope\` or \`paginated\` config adds. Drop \`${key}\` from the input schema.`,
			);
		}
	}
	return schema.safeExtend(baseShape);
}

const NOT_OBJECT =
	"procedure() with `scope` or `paginated` requires an object input schema or a discriminated union of objects. Use .input(z.object({...})) or .input(z.discriminatedUnion(key, [...])).";

function mergeInput(
	baseShape: z.ZodRawShape | null,
	schema: z.ZodType,
): z.ZodType {
	if (baseShape === null) return schema;
	if (schema instanceof z.ZodObject) return extendObject(baseShape, schema);
	if (schema instanceof z.ZodDiscriminatedUnion) {
		const [first, ...rest] = schema.options.map((option) => {
			if (!(option instanceof z.ZodObject)) throw new Error(NOT_OBJECT);
			return extendObject(baseShape, option);
		});
		if (first) {
			return z.discriminatedUnion(schema.def.discriminator, [first, ...rest]);
		}
	}
	throw new Error(NOT_OBJECT);
}

function createBuilder<
	TContext extends Record<string, unknown>,
	TBaseInput extends AnySides,
>(state: BuilderState): ProcedureBuilder<TContext, TBaseInput> {
	const { chain, baseShape, scope } = state;

	function terminate(on: OrpcChain) {
		return (fn: OrpcHandlerFn): OrpcTerminal =>
			(baseShape === null ? on : on.input(z.object(baseShape))).handler(fn);
	}

	function terminals(end: (fn: OrpcHandlerFn) => OrpcTerminal) {
		return {
			handler: (fn: OrpcHandlerFn) => stamp(end(fn), "mutation", scope),
			query: (fn: OrpcHandlerFn) => stamp(end(fn), "query", scope),
			mutation: (fn: OrpcHandlerFn) => stamp(end(fn), "mutation", scope),
		};
	}

	const builder = {
		use(
			middleware: Middleware<Record<string, unknown>, Record<string, unknown>>,
		) {
			return createBuilder<TContext, TBaseInput>({
				chain: chain.use(toOrpcMiddleware(middleware)),
				baseShape,
				scope,
			});
		},

		input(userSchema: z.ZodType) {
			const withInputChain = chain.input(mergeInput(baseShape, userSchema));
			const run = (fn: OrpcHandlerFn) => withInputChain.handler(fn);

			const withInput = {
				output(outputSchema: z.ZodType) {
					const withOutputChain = withInputChain.output(outputSchema);
					const runWithOutput = (fn: OrpcHandlerFn) =>
						withOutputChain.handler(fn);
					return terminals(runWithOutput);
				},
				...terminals(run),
			};
			return withInput as unknown as ProcedureWithInput<
				TContext,
				MergedInput<TBaseInput, z.ZodType>
			>;
		},

		output(outputSchema: z.ZodType) {
			const withOutputChain = chain.output(outputSchema);
			const withOutput = {
				input(inputSchema: z.ZodType) {
					const innerChain = withOutputChain.input(
						mergeInput(baseShape, inputSchema),
					);
					const run = (fn: OrpcHandlerFn) => innerChain.handler(fn);
					return terminals(run);
				},
				...terminals(terminate(withOutputChain)),
			};
			return withOutput as unknown as ProcedureWithOutput<
				TContext,
				TBaseInput,
				AnySides
			>;
		},

		...terminals(terminate(chain)),
	};

	return builder as unknown as ProcedureBuilder<TContext, TBaseInput>;
}

export function createProcedure<
	TContext extends Record<string, unknown>,
	TStatements extends DefaultStatements = Record<string, string[]>,
	TEntity extends string = string,
>(): ProcedureFactory<TContext, TStatements, TEntity> {
	const base = os.$context<TContext>() as unknown as OrpcChain;

	function procedure(config?: ProcedureConfig<TStatements, TEntity>) {
		const opts = (config ?? {}) as ProcedureConfig<TStatements, TEntity> &
			BaseOptions<TEntity>;
		let chain: OrpcChain = base;

		chain = chain.use(createErrorLoggingMiddleware());

		const reads = opts.reads ?? [];
		const writes = opts.writes ?? [];
		assertValidEntityNames("reads", reads);
		assertValidEntityNames("writes", writes);
		if (reads.length > 0 || writes.length > 0) {
			chain = chain.use(createEntityHeadersMiddleware(reads, writes));
		}

		for (const kind of normalizeRateLimits(opts.rateLimit)) {
			chain = chain.use(createRateLimitMiddleware(kind));
		}

		const isAuth = "auth" in opts && opts.auth === true;
		if (isAuth) {
			chain = chain.use(createAuthMiddleware());
		}

		const scope = "scope" in opts ? opts.scope : undefined;
		if (scope) {
			chain = chain.use(createScopeMiddleware(scope));
		}

		if ("rbac" in opts && opts.rbac) {
			const [resource, actions] = opts.rbac;
			chain = chain.use(createPermissionMiddleware(resource, [...actions]));
		}

		if ("can" in opts && opts.can) {
			const [action, resource] = opts.can;
			chain = chain.use(createPermissionMiddleware(resource, [action]));
		}

		const isPaginated = opts.paginated === true || opts.paginated === "window";
		if (opts.sort && !isPaginated) {
			throw new Error("procedure(): `sort` needs `paginated`");
		}
		let baseShape: z.ZodRawShape | null = null;
		if (scope || isPaginated) {
			baseShape = {
				...(scope ? { [scopeInputKey(scope)]: z.string().min(1) } : {}),
				...(isPaginated ? pageShape(opts) : {}),
			};
		}

		return createBuilder({
			chain,
			baseShape,
			scope: scope ? scopeInputKey(scope) : null,
		});
	}

	return procedure as unknown as ProcedureFactory<
		TContext,
		TStatements,
		TEntity
	>;
}

export interface JobMessage<Body = unknown> {
	readonly id: string;
	readonly body: Body;
	readonly attempts: number;
	readonly timestamp: Date;
	ack(): void;
	retry(options?: { delaySeconds?: number }): void;
}

export interface JobBatch<Body = unknown> {
	readonly queue: string;
	readonly messages: readonly JobMessage<Body>[];
	ackAll(): void;
	retryAll(options?: { delaySeconds?: number }): void;
}

export interface JobScheduledEvent {
	readonly cron: string;
	readonly scheduledTime: number;
}

export function createJobs<TContext>(): {
	defineQueue<Body = unknown>(
		run: (batch: JobBatch<Body>, context: TContext) => Promise<void>,
	): (batch: JobBatch<Body>, context: TContext) => Promise<void>;
	defineScheduled(
		run: (event: JobScheduledEvent, context: TContext) => Promise<void>,
	): (event: JobScheduledEvent, context: TContext) => Promise<void>;
} {
	return {
		defineQueue: (run) => run,
		defineScheduled: (run) => run,
	};
}

export interface Register {}
