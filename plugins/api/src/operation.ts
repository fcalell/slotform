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

/** The adapters an operation can be exposed through, each with the type of its options: the generated client (and the CLI, which calls the same endpoint) and MCP. A plugin that lets another program call operations adds its own: `declare module "@slotform/api/operation" { interface Adapters { queue: { title: string } } }`. Options are plain JSON, and only that adapter and the app's policy read them. */
export interface Adapters {
	client: true;
	mcp: true;
}

/** The name of an adapter. `direct` is never one: it is the server's own code. */
export type Adapter = Exclude<keyof Adapters, "direct">;

/** The path a call arrived by: an exposed adapter, or a direct call in the server's own code. */
export type Via = Adapter | "direct";

/** The adapters an operation is exposed through, with the options each one reads. An operation with none is internal: only direct calls reach it. */
export type Exposure = { readonly [A in Adapter]?: Adapters[A] };

/** Why an operation refused before applying anything: no caller, no such (exposed and discoverable) operation, a missing or invisible subject, a caller without the right, invalid input, a submission made against an older contract or a page continuing past a row the list no longer holds (`stale`), a record or a reviewed selection that changed since the caller read it (`conflict`), a rate limit, or the application's own refusal. */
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
	/** For a mutation that declares `revisionField`, the revision its own write produced, whoever wrote after it. */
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
	Done<R> | Decided<D> | Refused | Failed | Applied | Unknown;

/** Any operation's outcome. */
export type Outcome<R = unknown, D = unknown> =
	QueryOutcome<R> | MutationOutcome<R, D>;

/** Where a stream's reader stands: the run it reads, and the number of that run's last chunk it holds, 0 for none. */
export interface StreamPosition {
	readonly run: string;
	readonly at: number;
}

/** One chunk at its place: a run's chunks are numbered from 1 with none left out. */
export interface StreamChunk<C = unknown> extends StreamPosition {
	readonly status: "chunk";
	readonly chunk: C;
}

/** One frame of a stream on the wire. `opened` comes first, once every check before the handler passed: `at` is the position it continues after, 0 for a new run. `ended` comes last, at the last chunk's position: a stream that stops without it, or without the refusal or failure that ended it, was cut. `unresumable` answers a resume the server cannot serve: nothing was lost but the run, so open the stream again from its start. */
export type StreamFrame<C = unknown> =
	| ({ readonly status: "opened" } & StreamPosition)
	| StreamChunk<C>
	| ({ readonly status: "ended" } & StreamPosition)
	| { readonly status: "unresumable" }
	| Refused
	| Failed;

/** An operation as a policy sees it: its dotted name, kind, exposure, scope key, paging, repeatability and the contract revision the call runs at (null for an internal operation with no JSON Schema form), which a stored call names when it runs later. Never its handler. */
export interface OperationInfo {
	readonly name: string;
	readonly kind: OperationKind;
	readonly expose: Exposure;
	readonly scope: string | null;
	readonly paging: Paging | null;
	readonly repeatable: boolean;
	readonly revision: string | null;
}

/** One exposed operation as a client or an agent reads it: input, result and decision as JSON Schema (a stream's result is one chunk), kind, scope key, paging, whether a query streams and can resume, repeatability, the resources a query reads and a mutation writes and the records it names of them, the mutation a selection read counts the members of, a query's lifetime and the age past which an observed answer is dropped, exposure, and the revision a submission must match, which covers what a call depends on: the input, result, decision, scope and what a write changes, never its exposure. Holds no handler, credential or grant. */
export interface OperationDescriptor {
	readonly kind: OperationKind;
	readonly summary: string | null;
	readonly input: JsonSchema | null;
	readonly output: JsonSchema | null;
	readonly decision: JsonSchema | null;
	readonly scope: string | null;
	readonly paging: Paging | null;
	readonly stream: boolean;
	/** Whether a stream may continue a run after a position; one that may not answers a resume with `unresumable`. */
	readonly resumable: boolean;
	readonly repeatable: boolean;
	readonly reads: readonly string[];
	readonly writes: readonly string[];
	/** The entities of `reads` or `writes` the call names one record of, each by the input field that holds its id: a change to one record refreshes the reads of that record and every read of the entity as a whole, and leaves the reads of its other records. */
	readonly records: Readonly<Record<string, string>>;
	/** For a selection read, the dotted name of the mutation whose eligible members it counts and snapshots; null for any other operation. */
	readonly selects: string | null;
	readonly lifetime: Lifetime;
	readonly maxAge: number | null;
	readonly expose: Exposure;
	readonly revision: string;
	/** The input field that carries the revision of the target the caller read: the mutation writes only while the target still has it, and refuses as `conflict` otherwise. Null when the mutation declares none. */
	readonly revisionField: string | null;
}

/** The metadata generated for a client operation, including the input schema only for queries. */
export type ClientDescriptor = Pick<
	OperationDescriptor,
	| "scope"
	| "paging"
	| "stream"
	| "resumable"
	| "reads"
	| "writes"
	| "records"
	| "lifetime"
	| "maxAge"
	| "revisionField"
	| "revision"
> &
	(
		| { readonly kind: "query"; readonly input: OperationDescriptor["input"] }
		| { readonly kind: "mutation" }
	);

/** The descriptor of an operation exposed to the adapter `A`, as that adapter reads it: `expose` holds its own options and names no other adapter. */
export type ExposedDescriptor<A extends Adapter> = OperationDescriptor & {
	readonly expose: { readonly [K in A]: Adapters[K] };
};

/** The application's decision, applied by every adapter and by direct calls before any operation runs or discloses: `discover` answers the names of those `operations` that a caller may know, all of them at once so that the application can ask its own store one question (one it leaves out refuses as unknown, even called by name), `authorize` refuses a validated call or, for a mutation, returns `decide(value)` to answer the policy's own next step (an approval to ask for) instead of running it, `project` narrows a result to what the caller may see before the result schema validates it. `decision` is the schema of that next step: every mutation's description carries it. */
export interface OperationPolicy<C = Record<string, unknown>, D = unknown> {
	decision?: z.ZodType<D>;
	discover?(request: {
		operations: readonly OperationInfo[];
		context: C;
		via: Via;
	}): ReadonlySet<string> | Promise<ReadonlySet<string>>;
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

export class UnresumableError extends Error {
	constructor() {
		super("The run can no longer be continued");
		this.name = "UnresumableError";
	}
}

/** What a `stream: "resumable"` handler throws when it no longer holds the run, or the chunks after the position, it was asked to continue: `throw unresumable()`. The reader opens the stream again from its start. */
export function unresumable(): UnresumableError {
	return new UnresumableError();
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

declare const committedMark: unique symbol;

/** What a mutation declaring `revisionField` answers once it wrote, which `committed(result, revision)` makes. */
export interface Committed<R> {
	readonly [committedMark]: true;
	readonly result: R;
	readonly revision: string;
}

const COMMITTED = Symbol.for("slotform.committed");

/** The completion of a versioned mutation: its result, and the revision its conditional write returned (`update ... where version = <the one read> returning version`), never one read back afterwards. */
export function committed<R>(result: R, revision: string): Committed<R> {
	return { [COMMITTED]: true, result, revision } as unknown as Committed<R>;
}

export function isCommitted(value: unknown): value is Committed<unknown> {
	return (
		typeof value === "object" &&
		value !== null &&
		(value as Record<symbol, unknown>)[COMMITTED] === true
	);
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
