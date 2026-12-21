import type { z } from "zod";
import type { JsonSchema } from "./schema.ts";

/** A query reads and changes nothing; a mutation may change state, start work, issue a credential or record evidence, even when it returns a report. */
export type OperationKind = "query" | "mutation";

/** How a query pages its rows: a cursor over a stable order, or a window of offsets over a counted result. */
export type Paging = "cursor" | "window";

/** How long a client may keep a query's answer: `retained` (the default) keeps it cached after its last observer leaves and draws it again while a refresh runs or fails; `observed` serves only the observers it was fetched for, is never preloaded or kept for a later visit, and is cleared when its last observer leaves, the connection drops or a refresh fails. */
export type Lifetime = "retained" | "observed";

/** A query's declared lifetime: a `Lifetime`, or `{ maxAge }`, which is `observed` and never drawn once older than `maxAge` milliseconds from its fetch, whether or not a refresh answered. */
export type DeclaredLifetime = Lifetime | { readonly maxAge: number };

/** The adapters an operation can be exposed through: the generated client (and the CLI, which calls the same endpoint) and MCP. */
export type Adapter = "client" | "mcp";

/** The path a call arrived by: an exposed adapter, or a direct call in the server's own code. */
export type Via = Adapter | "direct";

/** The adapters an operation is exposed through. An operation with none is internal: only direct calls reach it. */
export type Exposure = Readonly<Partial<Record<Adapter, true>>>;

/** Why an operation refused before applying anything: no caller, no such (exposed and discoverable) operation, a missing or invisible subject, a caller without the right, invalid input, a submission made against an older contract or a page continuing past a row the list no longer holds, a rate limit, or the application's own refusal. */
export type RefusalReason =
	| "unauthenticated"
	| "unknown"
	| "missing"
	| "forbidden"
	| "invalid"
	| "stale"
	| "conflict"
	| "limited"
	| "refused";

/** One problem with the input, at the path of the field it belongs to. */
export interface Issue {
	readonly path: readonly (string | number)[];
	readonly message: string;
}

/** A refusal: nothing was applied. `message` is a sentence the caller can act on. */
export interface Refusal {
	readonly reason: RefusalReason;
	readonly message: string;
	readonly issues: readonly Issue[];
}

/** The operation completed and its result is permitted and valid. */
export interface Done<R> {
	readonly status: "done";
	readonly result: R;
	/** For a mutation that declares `revisionField`, the target's revision once it applied. */
	readonly revision?: string;
}

/** A mutation returned a next step (an impact to review, a fresh quote) and applied nothing. */
export interface Decided<D> {
	readonly status: "decision";
	readonly decision: D;
}

/** Known not applied. */
export interface Refused {
	readonly status: "refused";
	readonly refusal: Refusal;
}

/** A mutation's effect committed, but its result cannot be disclosed: projection or result validation failed, or access to it was lost. Never a reason to submit again. */
export interface Applied {
	readonly status: "applied";
}

/** Nothing was applied: a query failed, or a mutation failed before its handler started. */
export interface Failed {
	readonly status: "failed";
}

/** A mutation may or may not have applied: it failed after it started, or its response was lost. Reconcile through a status query, never by submitting again. */
export interface Unknown {
	readonly status: "unknown";
}

/** What a query answers on every adapter. */
export type QueryOutcome<R> = Done<R> | Refused | Failed;

/** What a mutation answers on every adapter. */
export type MutationOutcome<R, D = never> =
	| Done<R>
	| Decided<D>
	| Refused
	| Failed
	| Applied
	| Unknown;

/** Any operation's outcome. */
export type Outcome<R = unknown, D = unknown> =
	| QueryOutcome<R>
	| MutationOutcome<R, D>;

/** An operation as a policy sees it: its dotted name, kind, exposure, scope key, paging and repeatability. Never its handler. */
export interface OperationInfo {
	readonly name: string;
	readonly kind: OperationKind;
	readonly expose: Exposure;
	readonly scope: string | null;
	readonly paging: Paging | null;
	readonly repeatable: boolean;
}

/** One exposed operation as a client or an agent reads it: input, result and decision as JSON Schema (a stream's result is one chunk), kind, scope key, paging, whether a query streams, repeatability, the resources a query reads and a mutation writes and the records it names of them, a query's lifetime and the age past which an observed answer is dropped, exposure, and the revision a submission must match. Holds no handler, credential or grant. */
export interface OperationDescriptor {
	readonly kind: OperationKind;
	readonly summary: string | null;
	readonly input: JsonSchema | null;
	readonly output: JsonSchema | null;
	readonly decision: JsonSchema | null;
	readonly scope: string | null;
	readonly paging: Paging | null;
	readonly stream: boolean;
	readonly repeatable: boolean;
	readonly reads: readonly string[];
	readonly writes: readonly string[];
	/** The entities of `reads` or `writes` the call names one record of, each by the input field that holds its id: a change to one record refreshes the reads of that record and every read of the entity as a whole, and leaves the reads of its other records. */
	readonly records: Readonly<Record<string, string>>;
	readonly lifetime: Lifetime;
	readonly maxAge: number | null;
	readonly expose: Exposure;
	readonly revision: string;
	/** The input field that carries the revision of the target the caller read: the call is refused as `conflict` when the target has moved past it. Null when the mutation declares none. */
	readonly revisionField: string | null;
}

/** The application's decision, applied by every adapter and by direct calls before any operation runs or discloses: `discover` hides an operation from a caller (a hidden operation refuses as unknown, even called by name), `authorize` refuses a validated call or, for a mutation, returns `decide(value)` to answer the policy's own next step (an approval to ask for) instead of running it, `project` narrows a result to what the caller may see before the result schema validates it. `decision` is the schema of that next step: every mutation's description carries it. */
export interface OperationPolicy<C = Record<string, unknown>, D = unknown> {
	decision?: z.ZodType<D>;
	discover?(request: {
		operation: OperationInfo;
		context: C;
		via: Via;
	}): boolean | Promise<boolean>;
	authorize?(request: {
		operation: OperationInfo;
		context: C;
		input: unknown;
		via: Via;
	}):
		| Refusal
		| Decision<D>
		| undefined
		| Promise<Refusal | Decision<D> | undefined>;
	project?(request: {
		operation: OperationInfo;
		context: C;
		result: unknown;
		via: Via;
	}): unknown;
	revision?(request: {
		entity: string;
		id: unknown;
		context: C;
	}): string | null | Promise<string | null>;
}

/** `src/worker/policy.ts` default-exports one: the application's discovery, authorization and projection for every operation. */
export function definePolicy<C = Record<string, unknown>, D = unknown>(
	policy: OperationPolicy<C, D>,
): OperationPolicy<C, D> {
	return policy;
}

/** Thrown by a handler or a step: the operation refuses and applies nothing. */
export class RefusalError extends Error {
	readonly refusal: Refusal;
	constructor(refusal: Refusal) {
		super(refusal.message);
		this.name = "RefusalError";
		this.refusal = refusal;
	}
}

/** The refusal a handler throws when it applies nothing: `throw refuse("The price changed", { issues: [{ path: ["quote"], message: "..." }] })`. `reason` defaults to `refused`, or `invalid` when issues are given. */
export function refuse(
	message: string,
	options?: {
		reason?: Exclude<RefusalReason, "unknown" | "stale">;
		issues?: readonly Issue[];
	},
): RefusalError {
	const issues = options?.issues ?? [];
	return new RefusalError({
		reason: options?.reason ?? (issues.length > 0 ? "invalid" : "refused"),
		message,
		issues,
	});
}

declare const decisionMark: unique symbol;

/** A mutation's next step, which `decide(value)` makes and the handler returns instead of applying. */
export interface Decision<D> {
	readonly [decisionMark]: true;
	readonly decision: D;
}

const DECISION = Symbol.for("slotform.decision");

export function decide<D>(decision: D): Decision<D> {
	return { [DECISION]: true, decision } as unknown as Decision<D>;
}

export function isDecision(value: unknown): value is Decision<unknown> {
	return (
		typeof value === "object" &&
		value !== null &&
		(value as Record<symbol, unknown>)[DECISION] === true
	);
}

/** The schemas an operation declares, which the executor validates against. */
export interface OperationSchemas {
	readonly input: z.ZodType | null;
	readonly output: z.ZodType | null;
	readonly decision: z.ZodType | null;
}

/** What `src/worker/provided.ts` default-exports: the operations an app defines while it runs, such as the verbs an installed extension adds. `operations()` answers those defined now, by dotted name, each made with `query(...)` or `mutation(...)` as a route's is, and each runs through the same pipeline: discovery, input validation, steps, authorization, the handler, projection and result validation, on MCP and direct calls. A name the routes hold stays the routes', and one exposed to the client, whose wire is generated, is not served. */
export interface ProvidedOperations {
	operations(): Readonly<Record<string, unknown>>;
}

export function defineProvided(
	provided: ProvidedOperations,
): ProvidedOperations {
	return provided;
}
