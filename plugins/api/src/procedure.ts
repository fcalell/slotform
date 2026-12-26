import type { KnownKeys } from "@slotform/cli/runtime";
import { z } from "zod";
import { type Credential, presented } from "./credential.ts";
import type { Choose, Member } from "./lib/chosen.ts";
import { DEFAULT_LIMIT, LIMIT_CEILING, MAX_LIMIT } from "./lib/limits.ts";
import {
	type Committed,
	type committed,
	type Decision,
	type DeclaredLifetime,
	type decide,
	type Exposure,
	type Lifetime,
	type OperationKind,
	type Paging,
	type RefusalError,
	refuse,
} from "./operation.ts";
import { describeSchema, type Eligible, eligible } from "./schema.ts";
import type { Operation } from "./types.ts";
import { ENTITY_NAME_RE } from "./wire.ts";

export { ORG_RULES_PATH, SCOPE_ROUTES_PATH } from "./wire.ts";

function scopeWords(name: string): string {
	return name
		.replace(/([a-z0-9])([A-Z])/g, "$1 $2")
		.replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
		.split(/[\s_-]+/)
		.filter(Boolean)
		.join(" ")
		.toLowerCase();
}

/** The sentence a `forbidden` refusal answers when the member's role lacks the action and the caller gives none of its own. */
export const ROLE_REFUSAL = "Your role cannot do this";

const SIGN_IN_AGAIN = "Sign in again to go on";

/** The refusal a scoped call answers when the scope's row is missing or not visible: reason `missing`, "No such <scope>" with the scope's name in plain words (`lineItem` reads "No such line item"). With `at`, the input key that named the scope, the refusal's issue sits on it, which tells the client the caller lost the scope itself. */
export function noSuch(scope: { name: string }, at?: string): RefusalError {
	const message = `No such ${scopeWords(scope.name)}`;
	return refuse(message, {
		reason: "missing",
		issues: at === undefined ? [] : [{ path: [at], message }],
	});
}

type Promisable<T> = T | Promise<T>;
type DefaultStatements = Record<string, readonly string[]>;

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
	/** Who may call it from outside: the app's client, MCP or both. Left out, only the server's own code can. */
	expose?: Exposure;
	summary?: string;
	/** Limits calls by the caller's address, or by the input's `email` field. Cloudflare only: with no limiter bound, a call fails outside dev. */
	rateLimit?: RateLimitKind | readonly RateLimitKind[];
	paginated?: boolean | "window";
	maxLimit?: number;
	sort?: readonly [string, ...string[]];
	/** The entities a query reads: a mutation that writes one of them refreshes it. */
	reads?: readonly TEntity[];
	/** The entities a mutation writes. */
	writes?: readonly TEntity[];
	/** For an entity in `reads` or `writes`, the input field that holds the id of the one record the call names: a change then refreshes only that record's reads and the reads of the whole entity. */
	records?: Partial<Record<TEntity, string>>;
	/** A mutation's required input field carrying the revision of its one `records` target that the caller read, an opaque string: the handler writes only while the target still has it, and answers `committed(result, revision)` with the one that write returned. */
	revisionField?: string;
	/** The mutation may be sent again unchanged with the same effect. Nothing else is retried. */
	repeatable?: true;
	/** A query that reviews a selection: the dotted name of the mutation of the same scope that acts on it. Its input is the filter, its handler answers every member that mutation may act on, and the caller reads their count and the snapshot a `QuerySelection` carries. */
	selects?: string;
	lifetime?: DeclaredLifetime;
	/** A query whose handler yields its chunks: `true`, or `"resumable"` for one that can continue a run after the position a reader holds. */
	stream?: true | "resumable";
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

export type OperationConfig<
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

type Envelope<O, T> = O extends { paginated: "window" }
	? { data: T[]; total: number; offset: number }
	: O extends { paginated: true }
		? { data: T[]; nextCursor: string | null }
		: T;

type OutputSides<O, TSchema extends z.ZodType> = Sides<
	Envelope<O, z.output<TSchema>>,
	Envelope<O, z.input<TSchema>>
>;

declare const unsetMark: unique symbol;
type Unset = { readonly [unsetMark]: true };

type ExposeOf<O> = O extends { expose: infer E extends Exposure } ? E : object;

type KnownExposure<O> = O extends { expose: infer E }
	? { expose: KnownKeys<E, Exposure> }
	: unknown;

type PagingOf<O> = O extends { paginated: "window" }
	? "window"
	: O extends { paginated: true }
		? "cursor"
		: null;

interface HandlerOptions<TContext, TInput> {
	input: TInput;
	context: TContext;
}

interface StreamHandlerOptions<TContext, TInput>
	extends HandlerOptions<TContext, TInput> {
	signal: AbortSignal;
}

interface ResumableHandlerOptions<TContext, TInput>
	extends StreamHandlerOptions<TContext, TInput> {
	run: string;
	after: number;
}

interface MutationHandlerOptions<TContext, TInput, TDecision>
	extends HandlerOptions<TContext, TInput> {
	submission: string | null;
	decide: (decision: TDecision) => Decision<TDecision>;
	chosen: Choose;
}

interface VersionedHandlerOptions<TContext, TInput, TDecision>
	extends MutationHandlerOptions<TContext, TInput, TDecision> {
	committed: typeof committed;
}

type QueryTerminal<
	O,
	TContext,
	TInput extends AnySides,
	TOutput,
	TOutputHandler,
> = O extends { writes: readonly unknown[] } | { repeatable: true }
	? (
			correction: "A query reads and changes nothing: drop `writes` and `repeatable`, or define it with mutation()",
		) => never
	: O extends { selects: string }
		? SelectionTerminal<O, TContext, TInput, TOutput>
		: O extends { stream: true | "resumable" }
			? StreamTerminal<O, TContext, TInput, TOutput, TOutputHandler>
			: <TResult extends [TOutput] extends [Unset] ? unknown : TOutputHandler>(
					fn: (
						opts: HandlerOptions<TContext, TInput["handler"]>,
					) => Promisable<TResult>,
				) => Operation<
					TInput["client"],
					[TOutput] extends [Unset] ? TResult : TOutput,
					TInput["scope"],
					"query",
					never,
					ExposeOf<O>,
					PagingOf<O>,
					false
				>;

type SelectionTerminal<
	O,
	TContext,
	TInput extends AnySides,
	TOutput,
> = O extends { paginated: true | "window" } | { stream: true | "resumable" }
	? (
			correction: "A selection read answers a count and a snapshot: drop `paginated` and `stream`",
		) => never
	: [TOutput] extends [Unset]
		? (
				fn: (
					opts: HandlerOptions<TContext, TInput["handler"]>,
				) => Promisable<readonly Member[]>,
			) => Operation<
				TInput["client"],
				Eligible,
				TInput["scope"],
				"query",
				never,
				ExposeOf<O>,
				null,
				false
			>
		: (
				correction: "A selection read answers a count and a snapshot: drop .output()",
			) => never;

type StreamTerminal<
	O,
	TContext,
	TInput extends AnySides,
	TOutput,
	TOutputHandler,
> = O extends
	| { paginated: true | "window" }
	| { lifetime: DeclaredLifetime }
	| { expose: { mcp: true } }
	? (
			correction: "A stream is read whole by the client alone: drop `paginated`, `lifetime` and `expose.mcp`",
		) => never
	: <TChunk extends [TOutput] extends [Unset] ? unknown : TOutputHandler>(
			fn: (
				opts: O extends { stream: "resumable" }
					? ResumableHandlerOptions<TContext, TInput["handler"]>
					: StreamHandlerOptions<TContext, TInput["handler"]>,
			) => AsyncIterable<TChunk>,
		) => Operation<
			TInput["client"],
			([TOutput] extends [Unset] ? TChunk : TOutput)[],
			TInput["scope"],
			"query",
			never,
			ExposeOf<O>,
			null,
			true
		>;

type MutationTerminal<
	O,
	TContext,
	TInput extends AnySides,
	TOutput,
	TOutputHandler,
	TDecision,
> = O extends
	| { paginated: true | "window" }
	| { sort: readonly unknown[] }
	| { reads: readonly unknown[] }
	| { lifetime: DeclaredLifetime }
	| { stream: true | "resumable" }
	| { selects: string }
	? (
			correction: "A mutation neither pages, streams, reviews a selection nor reads into the cache: drop `paginated`, `sort`, `reads`, `lifetime`, `selects` and `stream`, or define it with query()",
		) => never
	: <TResult extends [TOutput] extends [Unset] ? unknown : TOutputHandler>(
			fn: O extends { revisionField: string }
				? (
						opts: VersionedHandlerOptions<
							TContext,
							TInput["handler"],
							TDecision
						>,
					) => Promisable<Committed<TResult> | Decision<TDecision>>
				: (
						opts: MutationHandlerOptions<
							TContext,
							TInput["handler"],
							TDecision
						>,
					) => Promisable<TResult | Decision<TDecision>>,
		) => Operation<
			TInput["client"],
			[TOutput] extends [Unset] ? null : TOutput,
			TInput["scope"],
			"mutation",
			TDecision,
			ExposeOf<O>,
			null,
			false
		>;

export interface OperationBuilder<
	TKind extends OperationKind,
	O,
	TContext extends Record<string, unknown>,
	TInput extends AnySides,
	TOutput extends AnySides | Unset = Unset,
	TDecision = never,
> {
	use<TExtra extends Record<string, unknown>>(
		middleware: Middleware<TContext, TExtra>,
	): OperationBuilder<TKind, O, TContext & TExtra, TInput, TOutput, TDecision>;
	input<TSchema extends z.ZodType>(
		schema: TSchema,
	): OperationBuilder<
		TKind,
		O,
		TContext,
		MergedInput<TInput, TSchema>,
		TOutput,
		TDecision
	>;
	output<TSchema extends z.ZodType>(
		schema: TSchema,
	): OperationBuilder<
		TKind,
		O,
		TContext,
		TInput,
		OutputSides<O, TSchema>,
		TDecision
	>;
	decision: TKind extends "mutation"
		? <TSchema extends z.ZodType>(
				schema: TSchema,
			) => OperationBuilder<
				TKind,
				O,
				TContext,
				TInput,
				TOutput,
				z.output<TSchema>
			>
		: (
				correction: "Only a mutation returns a next step: define it with mutation()",
			) => never;
	run: TKind extends "query"
		? QueryTerminal<
				O,
				TContext,
				TInput,
				TOutput extends AnySides ? TOutput["client"] : Unset,
				TOutput extends AnySides ? TOutput["handler"] : unknown
			>
		: MutationTerminal<
				O,
				TContext,
				TInput,
				TOutput extends AnySides ? TOutput["client"] : Unset,
				TOutput extends AnySides ? TOutput["handler"] : unknown,
				TDecision
			>;
}

/** Defines one operation of a kind: `query(config)` or `mutation(config)`, then `.input()`, `.output()`, `.decision()` (a mutation's) and `.run(handler)`. */
export type OperationFactory<
	TKind extends OperationKind,
	TBase extends Record<string, unknown>,
	TStatements extends DefaultStatements,
	TEntity extends string = string,
> = <
	const O extends OperationConfig<
		TStatements,
		TEntity
	> = PublicOptions<TEntity>,
>(
	config?: O & KnownExposure<O>,
) => OperationBuilder<TKind, O, ResolvedContext<O, TBase>, InputAdditions<O>>;

/** The two ways an app defines an operation, as the generated module exports them. */
export interface Operations<
	TBase extends Record<string, unknown>,
	TStatements extends DefaultStatements,
	TEntity extends string = string,
> {
	query: OperationFactory<"query", TBase, TStatements, TEntity>;
	mutation: OperationFactory<"mutation", TBase, TStatements, TEntity>;
}

/** When a step runs: `caller` steps run before the input is read (identity, an address's rate), `subject` steps after it validates (scope, role, per-input limits, the app's own middleware). */
export type StepPhase = "caller" | "subject";

export interface Step {
	readonly phase: StepPhase;
	readonly identifies?: true;
	run(state: {
		context: Record<string, unknown>;
		input: unknown;
	}): Promise<Record<string, unknown>>;
}

export type Handler = (opts: {
	input: unknown;
	context: Record<string, unknown>;
	submission: string | null;
	decide: typeof decide;
	committed?: typeof committed;
	chosen?: Choose;
	signal?: AbortSignal;
	run?: string;
	after?: number;
}) => unknown;

/** What the builder records about an operation: everything the executor, the adapters and generation read. */
export interface OperationDefinition {
	readonly kind: OperationKind;
	readonly expose: Exposure;
	readonly summary: string | null;
	readonly scope: string | null;
	readonly paging: Paging | null;
	readonly stream: boolean;
	readonly resumable: boolean;
	readonly repeatable: boolean;
	readonly selects: string | null;
	readonly reads: readonly string[];
	readonly writes: readonly string[];
	readonly records: Readonly<Record<string, string>>;
	readonly revisionField: string | null;
	readonly lifetime: Lifetime;
	readonly maxAge: number | null;
	readonly input: z.ZodType | null;
	readonly output: z.ZodType | null;
	readonly decision: z.ZodType | null;
	readonly steps: readonly Step[];
	readonly handler: Handler;
	readonly problems: readonly string[];
}

export const DEFINITION = "~slotform";

/** The definition behind an operation, or null for any other value. */
export function definitionOf(node: unknown): OperationDefinition | null {
	if (typeof node !== "object" || node === null) return null;
	const definition = (node as Record<string, unknown>)[DEFINITION];
	return typeof definition === "object" && definition !== null
		? (definition as OperationDefinition)
		: null;
}

function credentialRefusal(error: unknown): RefusalError | null {
	if (typeof error !== "object" || error === null) return null;
	const { statusCode, body } = error as {
		statusCode?: unknown;
		body?: { message?: unknown } | null;
	};
	const message =
		typeof body?.message === "string" ? body.message : SIGN_IN_AGAIN;
	if (statusCode === 401 || statusCode === 403) {
		return refuse(message, { reason: "unauthenticated" });
	}
	if (statusCode === 429) {
		return refuse(message, { reason: "limited" });
	}
	return null;
}

type SessionReader = {
	reqHeaders?: Headers;
	credential?: Credential;
	auth?: {
		api: {
			getSession: (opts: {
				headers: Headers;
				query: { disableCookieCache: true };
			}) => Promise<{ user: unknown; session: unknown } | null>;
		};
	};
};

export async function identify(
	context: Record<string, unknown>,
): Promise<{ user: unknown; session: unknown }> {
	const { credential, auth, reqHeaders } = context as SessionReader;
	if (credential?.kind === "delegated") {
		return {
			user: credential.identity.user,
			session: credential.identity.session,
		};
	}
	const headers =
		credential && reqHeaders ? presented(credential, reqHeaders) : null;
	if (!auth || !headers) {
		throw refuse(SIGN_IN_AGAIN, { reason: "unauthenticated" });
	}
	let sessionData: { user: unknown; session: unknown } | null;
	try {
		sessionData = await auth.api.getSession({
			headers,
			query: { disableCookieCache: true },
		});
	} catch (error) {
		throw credentialRefusal(error) ?? error;
	}
	if (!sessionData?.session || !sessionData?.user) {
		throw refuse(SIGN_IN_AGAIN, { reason: "unauthenticated" });
	}
	return { user: sessionData.user, session: sessionData.session };
}

const authStep: Step = {
	phase: "caller",
	identifies: true,
	run: ({ context }) => identify(context),
};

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

function scopeStep(scope: ScopeLike): Step {
	const key = scopeInputKey(scope);
	return {
		phase: "subject",
		async run({ context, input }) {
			const { tenancy, user } = context as {
				user: { id: string };
			} & TenancyContext;
			const id = (input as Record<string, unknown>)[key];
			const resolved =
				typeof id === "string"
					? await tenancy.resolve(scope, id, user.id)
					: null;
			if (!resolved) throw noSuch(scope, key);
			return resolved;
		},
	};
}

function permissionStep(permissions: Record<string, readonly string[]>): Step {
	return {
		phase: "subject",
		async run({ context }) {
			const { tenancy, member } = context as {
				member: { role: string };
			} & TenancyContext;
			if (!tenancy.can(member.role, permissions)) {
				throw refuse(ROLE_REFUSAL, { reason: "forbidden" });
			}
			return {};
		},
	};
}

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
	const email = (input as { email?: unknown } | null)?.email;
	if (typeof email !== "string" || email.length === 0) {
		throw refuse("Enter an email address", {
			issues: [{ path: ["email"], message: "Enter an email address" }],
		});
	}
	return email.toLowerCase();
}

function rateLimitStep(kind: RateLimitKind): Step {
	return {
		phase: kind === "ip" ? "caller" : "subject",
		async run({ context, input }) {
			const state = context as {
				reqHeaders?: Headers;
				_rateLimiter?: { ip?: RateLimitBinding; email?: RateLimitBinding };
				_devMode?: boolean;
			};
			if (state._devMode) return {};
			const limiter = state._rateLimiter?.[kind];
			if (!limiter) {
				throw new Error(
					`[api] an operation limits by "${kind}" but no ${kind} rate limiter is bound to the context. Configure the auth plugin with a rateLimiter binding, or provide { _rateLimiter: { ${kind}: binding } } from a runtime plugin.`,
				);
			}
			const key =
				kind === "ip"
					? extractIp(state.reqHeaders ?? new Headers())
					: extractEmail(input);
			const result = await limiter.limit({ key });
			if (!result.success) {
				throw refuse("Too many attempts. Try again later.", {
					reason: "limited",
				});
			}
			return {};
		},
	};
}

function middlewareStep(
	mw: Middleware<Record<string, unknown>, Record<string, unknown>>,
): Step {
	return {
		phase: "subject",
		async run({ context, input }) {
			return mw({ context, input });
		},
	};
}

function entityProblems(
	kind: "reads" | "writes",
	entities: readonly string[],
): string[] {
	return entities
		.filter((name) => !ENTITY_NAME_RE.test(name))
		.map(
			(name) =>
				`the entity "${name}" in \`${kind}\` may only hold letters, digits, "_", "." and "-": rename it`,
		);
}

function pageShape(opts: BaseOptions, problems: string[]): z.ZodRawShape {
	const declared = opts.maxLimit ?? MAX_LIMIT;
	const valid =
		Number.isInteger(declared) && declared >= 1 && declared <= LIMIT_CEILING;
	if (!valid) {
		problems.push(
			`\`maxLimit\` is a whole number from 1 to ${LIMIT_CEILING}, got ${declared}`,
		);
	}
	const max = valid ? declared : MAX_LIMIT;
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

function extendObject(
	baseShape: z.ZodRawShape,
	schema: z.ZodObject,
	problems: string[],
): z.ZodObject {
	for (const key of Object.keys(baseShape)) {
		if (key in schema.shape) {
			problems.push(
				`the input declares \`${key}\`, a key the \`scope\` or \`paginated\` config adds: drop \`${key}\` from the input schema`,
			);
		}
	}
	return schema.safeExtend(baseShape);
}

const NOT_OBJECT =
	"`scope` or `paginated` needs an object input or a discriminated union of objects: use .input(z.object({...})) or .input(z.discriminatedUnion(key, [...]))";

function mergeInput(
	baseShape: z.ZodRawShape | null,
	schema: z.ZodType | null,
	problems: string[],
): z.ZodType | null {
	if (baseShape === null) return schema;
	if (schema === null) return z.object(baseShape);
	if (schema instanceof z.ZodObject) {
		return extendObject(baseShape, schema, problems);
	}
	if (schema instanceof z.ZodDiscriminatedUnion) {
		const options = schema.options.flatMap((option) => {
			if (option instanceof z.ZodObject) {
				return [extendObject(baseShape, option, problems)];
			}
			problems.push(NOT_OBJECT);
			return [];
		});
		const [first, ...rest] = options;
		if (first) {
			return z.discriminatedUnion(schema.def.discriminator, [first, ...rest]);
		}
	}
	problems.push(NOT_OBJECT);
	return schema;
}

function envelope(paging: Paging | null, row: z.ZodType): z.ZodType {
	if (paging === "window") {
		return z.object({
			data: z.array(row),
			total: z.number().int().min(0),
			offset: z.number().int().min(0),
		});
	}
	if (paging === "cursor") {
		return z.object({ data: z.array(row), nextCursor: z.string().nullable() });
	}
	return row;
}

interface Declared {
	opts: BaseOptions;
	scope: string | null;
	paging: Paging | null;
	steps: Step[];
	baseShape: z.ZodRawShape | null;
	problems: string[];
}

interface BuilderState {
	steps: Step[];
	input: z.ZodType | null;
	output: z.ZodType | null;
	decision: z.ZodType | null;
}

function lifetimeOf(declared: DeclaredLifetime | undefined): {
	lifetime: Lifetime;
	maxAge: number | null;
} {
	if (typeof declared === "object") {
		return { lifetime: "observed", maxAge: declared.maxAge };
	}
	return { lifetime: declared ?? "retained", maxAge: null };
}

function recordProblems(
	kind: OperationKind,
	opts: BaseOptions,
	input: z.ZodType | null,
): string[] {
	const declared = kind === "query" ? "reads" : "writes";
	const entities = opts[declared] ?? [];
	const fields = input instanceof z.ZodObject ? Object.keys(input.shape) : [];
	return Object.entries(opts.records ?? {}).flatMap(([entity, field]) => [
		...(entities.includes(entity)
			? []
			: [
					`\`records\` names "${entity}", which the ${kind} does not list in \`${declared}\`: add it there or drop it from \`records\``,
				]),
		...(typeof field === "string" && fields.includes(field)
			? []
			: [
					`\`records\` names the record of "${entity}" by "${String(field)}", which is not a field of the input: name the input field that holds its id`,
				]),
	]);
}

function isOpaque(field: z.ZodType): boolean {
	if (field.safeParse(undefined).success) return false;
	try {
		return describeSchema(field, "input")?.type === "string";
	} catch {
		return false;
	}
}

function revisionProblems(
	kind: OperationKind,
	opts: BaseOptions,
	input: z.ZodType | null,
): string[] {
	const field = opts.revisionField;
	if (field === undefined) return [];
	const own =
		input instanceof z.ZodObject && Object.hasOwn(input.shape, field)
			? (input.shape[field] as z.ZodType)
			: null;
	return [
		...(kind === "mutation"
			? []
			: ["`revisionField` checks a write: only a mutation declares it"]),
		...(Object.keys(opts.records ?? {}).length === 1
			? []
			: [
					"`revisionField` checks one target: name exactly one record in `records`",
				]),
		...(own === null
			? [
					`\`revisionField\` names "${field}", which is not a field of the input: add the field that carries the revision the caller read`,
				]
			: isOpaque(own)
				? []
				: [
						`the revision field "${field}" is an opaque string the caller read, always sent: make it a required string`,
					]),
	];
}

function kindProblems(
	kind: OperationKind,
	declared: Declared,
	state: BuilderState,
): string[] {
	const { opts } = declared;
	const problems: string[] = [];
	if (opts.expose?.mcp && !opts.summary) {
		problems.push(
			"an operation exposed to MCP says what it does for an agent: add `summary`",
		);
	}
	if (kind === "query") {
		if (opts.writes && opts.writes.length > 0) {
			problems.push(
				"a query declares `writes`: an operation that changes anything is a mutation; define it with mutation()",
			);
		}
		if (opts.repeatable) {
			problems.push(
				"a query declares `repeatable`, which only a mutation carries: drop it",
			);
		}
		if (opts.selects !== undefined && (declared.paging || opts.stream)) {
			problems.push(
				"a selection read declares `paginated` or `stream`: it answers a count and a snapshot; drop it",
			);
		}
		if (opts.selects !== undefined && state.output) {
			problems.push(
				"a selection read declares .output(): it answers a count and a snapshot; drop it",
			);
		}
		const lifetime = opts.lifetime;
		if (
			typeof lifetime === "object" &&
			!(Number.isFinite(lifetime.maxAge) && lifetime.maxAge > 0)
		) {
			problems.push(
				"a query declares a `maxAge` that is no age: give the milliseconds an answer may stand, above zero",
			);
		}
		if (state.decision) {
			problems.push(
				"a query declares .decision(): only a mutation returns a next step",
			);
		}
		if (
			Object.keys(opts.expose ?? {}).length > 0 &&
			!state.output &&
			opts.selects === undefined
		) {
			problems.push(
				"an exposed query declares its result: add .output(schema)",
			);
		}
		if (opts.stream) {
			if (opts.expose?.mcp) {
				problems.push(
					"a stream is exposed to MCP, which answers a call whole: drop `expose.mcp`; the command line collects a stream's chunks",
				);
			}
			if (declared.paging) {
				problems.push(
					"a stream declares `paginated`: a stream delivers its chunks in order; drop `paginated`",
				);
			}
			if (opts.lifetime) {
				problems.push(
					"a stream declares `lifetime`: a stream is kept while observed and never preloaded; drop it",
				);
			}
		}
	} else {
		if (declared.paging) {
			problems.push(
				"a mutation declares `paginated`: only a query pages; define it with query() or drop `paginated`",
			);
		}
		if (opts.reads && opts.reads.length > 0) {
			problems.push(
				"a mutation declares `reads`: it names what it changes in `writes`",
			);
		}
		if (opts.lifetime) {
			problems.push(
				"a mutation declares `lifetime`: only a query's answer is kept; drop it",
			);
		}
		if (opts.selects !== undefined) {
			problems.push(
				"a mutation declares `selects`: the query that reviews its selection names it",
			);
		}
		if (opts.stream) {
			problems.push(
				"a mutation declares `stream`: only a query streams; define it with query()",
			);
		}
	}
	return problems;
}

function createBuilder(
	kind: OperationKind,
	declared: Declared,
	state: BuilderState,
): unknown {
	const run = (handler: Handler): Operation => {
		const problems = [
			...declared.problems,
			...kindProblems(kind, declared, state),
		];
		const input = mergeInput(declared.baseShape, state.input, problems);
		problems.push(
			...recordProblems(kind, declared.opts, input),
			...revisionProblems(kind, declared.opts, input),
		);
		const definition: OperationDefinition = {
			kind,
			expose: declared.opts.expose ?? {},
			summary: declared.opts.summary ?? null,
			scope: declared.scope,
			paging: declared.paging,
			stream: declared.opts.stream !== undefined,
			resumable: declared.opts.stream === "resumable",
			repeatable: declared.opts.repeatable === true,
			selects: declared.opts.selects ?? null,
			reads: declared.opts.reads ?? [],
			writes: declared.opts.writes ?? [],
			records: Object.fromEntries(
				Object.entries(declared.opts.records ?? {}).filter(
					(entry): entry is [string, string] => typeof entry[1] === "string",
				),
			),
			revisionField: declared.opts.revisionField ?? null,
			...lifetimeOf(
				declared.opts.lifetime ??
					(declared.opts.selects === undefined ? undefined : "observed"),
			),
			input,
			output:
				declared.opts.selects !== undefined
					? eligible
					: state.output
						? envelope(declared.paging, state.output)
						: null,
			decision: state.decision,
			steps: [...declared.steps, ...state.steps],
			handler,
			problems,
		};
		return { [DEFINITION]: definition } as unknown as Operation;
	};

	return {
		use(
			middleware: Middleware<Record<string, unknown>, Record<string, unknown>>,
		) {
			return createBuilder(kind, declared, {
				...state,
				steps: [...state.steps, middlewareStep(middleware)],
			});
		},
		input(schema: z.ZodType) {
			return createBuilder(kind, declared, { ...state, input: schema });
		},
		output(schema: z.ZodType) {
			return createBuilder(kind, declared, { ...state, output: schema });
		},
		decision(schema: z.ZodType) {
			return createBuilder(kind, declared, { ...state, decision: schema });
		},
		run,
	};
}

/** The app's `query` and `mutation` over its context, statements and entities; the generated operations module calls it. */
export function createOperations<
	TContext extends Record<string, unknown>,
	TStatements extends DefaultStatements = Record<string, string[]>,
	TEntity extends string = string,
>(): Operations<TContext, TStatements, TEntity> {
	const define =
		(kind: OperationKind) =>
		(config?: OperationConfig<TStatements, TEntity>) => {
			const opts = (config ?? {}) as OperationConfig<TStatements, TEntity> &
				BaseOptions<TEntity>;
			const problems = [
				...entityProblems("reads", opts.reads ?? []),
				...entityProblems("writes", opts.writes ?? []),
			];
			const steps: Step[] = [];
			const limits: readonly RateLimitKind[] = opts.rateLimit
				? typeof opts.rateLimit === "string"
					? [opts.rateLimit]
					: opts.rateLimit
				: [];
			for (const kind of limits) steps.push(rateLimitStep(kind));
			if ("auth" in opts && opts.auth === true) steps.push(authStep);
			const scope = "scope" in opts ? opts.scope : undefined;
			if (scope) steps.push(scopeStep(scope));
			const permissions: Record<string, string[]> = {};
			if ("rbac" in opts && opts.rbac) {
				const [resource, actions] = opts.rbac;
				permissions[resource] = [...actions];
			}
			if ("can" in opts && opts.can) {
				const [action, resource] = opts.can;
				permissions[resource] = [...(permissions[resource] ?? []), action];
			}
			if (Object.keys(permissions).length > 0) {
				steps.push(permissionStep(permissions));
			}
			const paging: Paging | null =
				opts.paginated === "window"
					? "window"
					: opts.paginated === true
						? "cursor"
						: null;
			if (opts.sort && !paging) problems.push("`sort` needs `paginated`");
			const baseShape: z.ZodRawShape | null =
				scope || paging
					? {
							...(scope ? { [scopeInputKey(scope)]: z.string().min(1) } : {}),
							...(paging ? pageShape(opts, problems) : {}),
						}
					: null;
			return createBuilder(
				kind,
				{
					opts,
					scope: scope ? scopeInputKey(scope) : null,
					paging,
					steps,
					baseShape,
					problems,
				},
				{ steps: [], input: null, output: null, decision: null },
			);
		};

	return {
		query: define("query"),
		mutation: define("mutation"),
	} as unknown as Operations<TContext, TStatements, TEntity>;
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
export type { Credential } from "./credential.ts";
