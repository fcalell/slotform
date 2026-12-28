import type { z } from "zod";
import { canonical } from "./lib/canonical.ts";
import type { Member } from "./lib/chosen.ts";
import { choose, type Review, snapshotOf } from "./lib/snapshot.ts";
import {
	type Adapter,
	committed,
	decide,
	type ExposedDescriptor,
	type Issue,
	isCommitted,
	isDecision,
	type OperationDescriptor,
	type OperationInfo,
	type OperationPolicy,
	type Outcome,
	type ProvidedOperations,
	type Refusal,
	RefusalError,
	type Refused,
	type StreamFrame,
	type StreamPosition,
	UnresumableError,
	type Via,
} from "./operation.ts";
import {
	DEFINITION,
	definitionOf,
	type OperationDefinition,
	type Step,
} from "./procedure.ts";
import { decodeInput, describeSchema, embedded } from "./schema.ts";
import type { Operation } from "./types.ts";

const NAME_SEGMENT = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

/** Every operation of a composed router by dotted name. */
export type Catalog = ReadonlyMap<string, OperationDefinition>;

function refusal(
	reason: Refusal["reason"],
	message: string,
	issues: readonly Issue[] = [],
): Refused {
	return { status: "refused", refusal: { reason, message, issues } };
}

const UNKNOWN_OPERATION = "No such operation";
const STALE =
	"This was made against an older version of the app. Reload and try again.";

function selectsProblem(
	definition: OperationDefinition,
	named: (name: string) => OperationDefinition | null | undefined,
): string | null {
	if (definition.selects === null) return null;
	const target = named(definition.selects);
	if (target?.kind !== "mutation") {
		return `\`selects\` names "${definition.selects}", which is no mutation: name the one that acts on the selection`;
	}
	return target.scope === definition.scope
		? null
		: `\`selects\` names "${definition.selects}", which has another scope: a selection is reviewed in the scope it is acted on in`;
}

/** Walks a router into its catalog. Throws one error naming every operation whose declaration cannot be served, and every key that is not a plain identifier, so a dotted name always means one path. */
export function catalogOf(router: unknown): Catalog {
	const catalog = new Map<string, OperationDefinition>();
	const problems: string[] = [];
	const walk = (node: unknown, path: string[]) => {
		const definition = definitionOf(node);
		const name = path.join(".");
		if (definition) {
			for (const problem of definition.problems) {
				problems.push(`${name}: ${problem}`);
			}
			catalog.set(name, definition);
			return;
		}
		if (typeof node !== "object" || node === null) {
			problems.push(
				`${name}: not an operation; define it with query(...) or mutation(...)`,
			);
			return;
		}
		for (const [key, child] of Object.entries(node)) {
			if (!NAME_SEGMENT.test(key)) {
				problems.push(
					`${[...path, key].join(".")}: a route key is a plain identifier, so its dotted name names one operation`,
				);
				continue;
			}
			walk(child, [...path, key]);
		}
	};
	walk(router, []);
	for (const [name, definition] of catalog) {
		const problem = selectsProblem(definition, (other) => catalog.get(other));
		if (problem) problems.push(`${name}: ${problem}`);
	}
	if (problems.length > 0) {
		throw new Error(
			`operations that cannot be served:\n${problems.map((line) => `  - ${line}`).join("\n")}`,
		);
	}
	return catalog;
}

/** Merges route namespaces, refusing a key two owners claim. */
export function mergeNamespaces(
	owned: readonly { owner: string; routes: Record<string, unknown> }[],
): Record<string, unknown> {
	const owners = new Map<string, string>();
	const merged: Record<string, unknown> = {};
	for (const { owner, routes } of owned) {
		for (const [key, value] of Object.entries(routes)) {
			const previous = owners.get(key);
			if (previous !== undefined) {
				throw new Error(
					`the route namespace "${key}" is claimed by both ${previous} and ${owner}: rename one`,
				);
			}
			owners.set(key, owner);
			merged[key] = value;
		}
	}
	return merged;
}

function fnv1a64(text: string): string {
	let hash = 0xcbf29ce484222325n;
	const prime = 0x100000001b3n;
	const bytes = new TextEncoder().encode(text);
	for (const byte of bytes) {
		hash ^= BigInt(byte);
		hash = BigInt.asUintN(64, hash * prime);
	}
	return hash.toString(16).padStart(16, "0");
}

/** An exposed operation's description for clients and agents; a mutation's decision is its own or the policy's next step. Throws when its input, result or decision has no JSON Schema form. */
export function descriptorOf(
	definition: OperationDefinition,
	policyDecision: z.ZodType | null = null,
): OperationDescriptor {
	const input = describeSchema(definition.input, "input");
	const output = describeSchema(definition.output, "output");
	const own = describeSchema(definition.decision, "output");
	const policy =
		definition.kind === "mutation"
			? describeSchema(policyDecision, "output")
			: null;
	const decision =
		own && policy
			? { anyOf: [embedded(own, "/anyOf/0"), embedded(policy, "/anyOf/1")] }
			: (own ?? policy);
	return {
		kind: definition.kind,
		summary: definition.summary,
		input,
		output,
		decision,
		scope: definition.scope,
		paging: definition.paging,
		stream: definition.stream,
		resumable: definition.resumable,
		repeatable: definition.repeatable,
		reads: definition.reads,
		writes: definition.writes,
		records: definition.records,
		selects: definition.selects,
		lifetime: definition.lifetime,
		maxAge: definition.maxAge,
		expose: definition.expose,
		revisionField: definition.revisionField,
		revision: fnv1a64(
			canonical({
				kind: definition.kind,
				scope: definition.scope,
				input,
				output,
				decision,
				paging: definition.paging,
				stream: definition.stream,
				resumable: definition.resumable,
				selects: definition.selects,
				repeatable: definition.repeatable,
				writes: [...definition.writes].sort(),
				records: definition.records,
				revisionField: definition.revisionField,
			}),
		),
	};
}

function issuesOf(error: z.ZodError): Issue[] {
	return error.issues.map((issue) => ({
		path: issue.path.filter(
			(segment): segment is string | number => typeof segment !== "symbol",
		),
		message: issue.message,
	}));
}

function failure(
	name: string,
	error: unknown,
): Extract<Outcome, { status: "refused" | "failed" }> {
	if (error instanceof RefusalError) {
		return { status: "refused", refusal: error.refusal };
	}
	console.error(`[api] ${name} failed:`, error);
	return { status: "failed" };
}

const RUN = /^[A-Za-z0-9_-]{1,64}$/;

function isPosition({ run, at }: StreamPosition): boolean {
	return RUN.test(run) && Number.isSafeInteger(at) && at >= 0;
}

function isAsyncIterable(value: unknown): value is AsyncIterable<unknown> {
	return (
		typeof value === "object" &&
		value !== null &&
		typeof (value as Record<symbol, unknown>)[Symbol.asyncIterator] ===
			"function"
	);
}

function exposedTo(definition: OperationDefinition, via: Via): boolean {
	return via === "direct" || definition.expose[via] !== undefined;
}

/** How one call reaches the executor: the adapter's context (the verified caller and the app's services), the path it came by, the contract revision it was made against (a direct call that names none is made against the one it enters at) and for a submission its identity. */
export interface CallRequest {
	readonly context: Record<string, unknown>;
	readonly via: Via;
	readonly revision?: string | null;
	readonly submission?: string | null;
	/** Ends a stream: its handler's signal aborts and no further chunk is sent. */
	readonly signal?: AbortSignal;
	/** The position a stream continues after, for a reader that lost it there. */
	readonly resume?: StreamPosition | null;
}

/** An operation a caller may discover, as the adapter it asked through reads it. */
export interface Discovered {
	name: string;
	descriptor: OperationDescriptor;
}

export interface Executor {
	readonly catalog: Catalog;
	/** The definition `name` names now: a route's, or one the app provides at run time; null when neither serves it. */
	definition(name: string): OperationDefinition | null;
	/** The description of `name` this executor serves, with the policy's decision; null when it has none. */
	describe(name: string): OperationDescriptor | null;
	/** Every operation exposed through `via`, by dotted name, as `via` reads it, whoever may discover it. */
	exposed<A extends Adapter>(via: A): Record<string, ExposedDescriptor<A>>;
	/** The operations exposed through `via` that the caller in `context` may discover, with their descriptions. */
	discover(
		context: Record<string, unknown>,
		via: Adapter,
	): Promise<Discovered[]>;
	/** Runs one call through exposure, discovery, the caller's steps, revision, input validation, the subject's steps, authorization, the handler, projection and result validation. A stream's call collects its chunks into one result. Never throws. */
	execute(name: string, input: unknown, request: CallRequest): Promise<Outcome>;
	/** Runs one stream through the same pipeline: `opened` once every check before the handler passed, then its chunks in order, each projected and validated as a result is, then `ended`. A refusal, a failure or `unresumable` ends it instead; the request's signal ends it with no last frame. Never throws. */
	open(
		name: string,
		input: unknown,
		request: CallRequest,
	): AsyncGenerator<StreamFrame, void, undefined>;
	/** The dotted name of a defined operation. */
	nameOf(operation: Operation): string | null;
}

export function createExecutor(
	catalog: Catalog,
	policy: OperationPolicy | null,
	provided: ProvidedOperations | null = null,
	reading: (context: Record<string, unknown>) => Record<string, unknown> = (
		context,
	) => context,
): Executor {
	const policyDecision = policy?.decision ?? null;
	const descriptions = new WeakMap<
		OperationDefinition,
		OperationDescriptor | Error
	>();
	const names = new Map<OperationDefinition, string>();
	for (const [name, definition] of catalog) names.set(definition, name);

	const describing = (
		definition: OperationDefinition,
	): OperationDescriptor | Error => {
		let description = descriptions.get(definition);
		if (!description) {
			try {
				description = descriptorOf(definition, policyDecision);
			} catch (error) {
				description = error instanceof Error ? error : new Error(String(error));
			}
			descriptions.set(definition, description);
		}
		return description;
	};
	const described = (
		definition: OperationDefinition,
	): OperationDescriptor | null => {
		const description = describing(definition);
		return description instanceof Error ? null : description;
	};
	const readBy = <A extends Adapter>(
		via: A,
		definition: OperationDefinition,
	): ExposedDescriptor<A> | null => {
		const options = definition.expose[via];
		const descriptor = options === undefined ? null : described(definition);
		return (
			descriptor &&
			({ ...descriptor, expose: { [via]: options } } as ExposedDescriptor<A>)
		);
	};
	const undescribed = (definition: OperationDefinition): string[] => {
		const description = describing(definition);
		return description instanceof Error
			? [`an exposed operation ${description.message}`]
			: [];
	};

	const problems = [...catalog].flatMap(([name, definition]) =>
		Object.keys(definition.expose).length === 0
			? []
			: undescribed(definition).map((problem) => `  - ${name}: ${problem}`),
	);
	if (problems.length > 0) {
		throw new Error(
			`operations that cannot be exposed:\n${problems.join("\n")}`,
		);
	}

	const revisionOf = (definition: OperationDefinition): string | null =>
		described(definition)?.revision ?? null;

	const infoOf = (
		name: string,
		definition: OperationDefinition,
	): OperationInfo => ({
		name,
		kind: definition.kind,
		expose: definition.expose,
		scope: definition.scope,
		paging: definition.paging,
		repeatable: definition.repeatable,
		revision: revisionOf(definition),
	});

	const reported = new Set<string>();
	const servable = (
		name: string,
		node: unknown,
	): OperationDefinition | undefined => {
		const definition = definitionOf(node);
		const problems = catalog.has(name)
			? ["a route's operation holds this name"]
			: !definition
				? ["not an operation; define it with query(...) or mutation(...)"]
				: [
						...definition.problems,
						...(definition.expose.client === true
							? [
									"the client's wire is generated, so it cannot be exposed there",
								]
							: []),
						...undescribed(definition),
						...[
							selectsProblem(
								definition,
								(other) =>
									catalog.get(other) ??
									definitionOf(provided?.operations()[other]),
							),
						].filter((problem) => problem !== null),
					];
		if (problems.length === 0) return definition ?? undefined;
		const report = `${name}: ${problems.join("; ")}`;
		if (!reported.has(report)) {
			reported.add(report);
			console.error(`[api] the provided operation ${report}`);
		}
		return undefined;
	};

	const definitionNamed = (name: string): OperationDefinition | undefined => {
		const own = catalog.get(name);
		if (own || !provided) return own;
		const operations = provided.operations();
		return Object.hasOwn(operations, name)
			? servable(name, operations[name])
			: undefined;
	};

	const everyDefinition = (): Array<[string, OperationDefinition]> => {
		const all = [...catalog];
		if (!provided) return all;
		for (const [name, node] of Object.entries(provided.operations())) {
			const definition = servable(name, node);
			if (definition) all.push([name, definition]);
		}
		return all;
	};

	const describe = (name: string): OperationDescriptor | null => {
		const definition = definitionNamed(name);
		return definition ? described(definition) : null;
	};

	const discoverable = async (
		operations: readonly OperationInfo[],
		context: Record<string, unknown>,
		via: Via,
	): Promise<ReadonlySet<string>> =>
		policy?.discover
			? policy.discover({ operations, context, via })
			: new Set(operations.map(({ name }) => name));

	type Admission =
		| { readonly outcome: Outcome }
		| {
				readonly operation: OperationInfo;
				readonly context: Record<string, unknown>;
				readonly input: unknown;
		  };

	async function admit(
		name: string,
		definition: OperationDefinition,
		raw: unknown,
		request: CallRequest,
	): Promise<Admission> {
		const { via } = request;
		const operation = infoOf(name, definition);
		let context = request.context;
		for (const step of definition.steps) {
			if (step.phase !== "caller") continue;
			context = { ...context, ...(await step.run({ context, input: raw })) };
		}
		if (
			!exposedTo(definition, via) ||
			!(await discoverable([operation], context, via)).has(name)
		) {
			return { outcome: refusal("unknown", UNKNOWN_OPERATION) };
		}
		const given = request.revision ?? null;
		const mustMatch = definition.kind === "mutation" && via === "client";
		if ((given !== null || mustMatch) && given !== operation.revision) {
			return { outcome: refusal("stale", STALE) };
		}
		let input: unknown;
		if (definition.input) {
			const parsed = await definition.input.safeParseAsync(
				await decodeInput(definition.input, raw),
			);
			if (!parsed.success) {
				return {
					outcome: refusal(
						"invalid",
						"Check the highlighted fields",
						issuesOf(parsed.error),
					),
				};
			}
			input = parsed.data;
		}
		for (const step of definition.steps) {
			if (step.phase !== "subject") continue;
			context = { ...context, ...(await step.run({ context, input })) };
		}
		const denied = await policy?.authorize?.({
			operation,
			context,
			input,
			via,
		});
		if (isDecision(denied)) {
			const next =
				definition.kind === "mutation" && policyDecision
					? await policyDecision.safeParseAsync(denied.decision)
					: null;
			if (!next?.success) {
				console.error(
					`[api] the policy answered ${name} with a decision it does not declare`,
				);
				return { outcome: { status: "failed" } };
			}
			return { outcome: { status: "decision", decision: next.data } };
		}
		if (denied) return { outcome: { status: "refused", refusal: denied } };
		const now = definitionNamed(name);
		if (
			now !== definition &&
			(!now || revisionOf(now) !== operation.revision)
		) {
			return { outcome: refusal("stale", STALE) };
		}
		return { operation, context, input };
	}

	function reviewOf(
		name: string,
		definition: OperationDefinition,
		context: Record<string, unknown>,
		input: unknown,
	): Review {
		const user = context.user as { id?: unknown } | undefined;
		const scope =
			definition.scope === null
				? null
				: (input as Record<string, unknown>)[definition.scope];
		return {
			caller: typeof user?.id === "string" ? user.id : null,
			scope: typeof scope === "string" ? scope : null,
			operation: name,
			revision: revisionOf(definition),
		};
	}

	async function eligibleIn(
		name: string,
		definition: OperationDefinition,
		context: Record<string, unknown>,
		input: unknown,
		members: readonly Member[],
	) {
		const target = definitionNamed(name);
		if (!target) throw new Error(`the mutation ${name} is no longer served`);
		const query =
			definition.scope === null
				? input
				: Object.fromEntries(
						Object.entries(input as Record<string, unknown>).filter(
							([key]) => key !== definition.scope,
						),
					);
		return snapshotOf(
			reviewOf(name, target, context, input),
			query ?? {},
			members,
		);
	}

	async function disclose(
		definition: OperationDefinition,
		operation: OperationInfo,
		context: Record<string, unknown>,
		via: Via,
		value: unknown,
	): Promise<Outcome> {
		const { name } = operation;
		const lost: Outcome =
			definition.kind === "query"
				? { status: "failed" }
				: { status: "applied" };
		try {
			const projected = policy?.project
				? await policy.project({ operation, context, result: value, via })
				: value;
			if (!definition.output) {
				return {
					status: "done",
					result: definition.kind === "query" ? projected : null,
				};
			}
			const result = await definition.output.safeParseAsync(projected);
			if (!result.success) {
				console.error(
					`[api] ${name}: the result does not match its output schema`,
					issuesOf(result.error),
				);
				return lost;
			}
			return { status: "done", result: result.data };
		} catch (error) {
			if (error instanceof RefusalError) {
				return definition.kind === "query"
					? { status: "refused", refusal: error.refusal }
					: lost;
			}
			console.error(`[api] ${name}: projecting the result failed:`, error);
			return lost;
		}
	}

	async function run(
		name: string,
		definition: OperationDefinition,
		raw: unknown,
		request: CallRequest,
	): Promise<Outcome> {
		const admitted = await admit(name, definition, raw, request);
		if ("outcome" in admitted) return admitted.outcome;
		const { operation, context, input } = admitted;

		let value: unknown;
		try {
			value = await definition.handler({
				input,
				context: definition.kind === "query" ? reading(context) : context,
				submission: request.submission ?? null,
				decide,
				...(definition.revisionField === null ? {} : { committed }),
				chosen: (selection, source) =>
					choose(reviewOf(name, definition, context, input), selection, source),
			});
			if (definition.selects !== null) {
				value = await eligibleIn(
					definition.selects,
					definition,
					context,
					input,
					value as readonly Member[],
				);
			}
		} catch (error) {
			if (error instanceof RefusalError) {
				return { status: "refused", refusal: error.refusal };
			}
			console.error(`[api] ${name} failed:`, error);
			return definition.kind === "query"
				? { status: "failed" }
				: { status: "unknown" };
		}

		if (isDecision(value)) {
			if (definition.kind === "query" || !definition.decision) {
				console.error(
					`[api] ${name} returned a decision it does not declare with .decision()`,
				);
				return { status: "failed" };
			}
			const decision = await definition.decision.safeParseAsync(value.decision);
			if (!decision.success) {
				console.error(`[api] ${name} returned an invalid decision`);
				return { status: "failed" };
			}
			return { status: "decision", decision: decision.data };
		}

		if (!isCommitted(value)) {
			if (definition.revisionField !== null) {
				console.error(
					`[api] ${name} declares \`revisionField\` and answered without committed(result, revision)`,
				);
				return { status: "applied" };
			}
			return disclose(definition, operation, context, request.via, value);
		}
		const { result, revision } = value;
		if (
			definition.revisionField === null ||
			typeof revision !== "string" ||
			revision === ""
		) {
			console.error(
				`[api] ${name} answered committed(...) ${definition.revisionField === null ? "and declares no `revisionField`" : "with no revision"}`,
			);
			return definition.kind === "query"
				? { status: "failed" }
				: { status: "applied" };
		}
		const disclosed = await disclose(
			definition,
			operation,
			context,
			request.via,
			result,
		);
		return disclosed.status === "done" ? { ...disclosed, revision } : disclosed;
	}

	async function* stream(
		name: string,
		definition: OperationDefinition,
		raw: unknown,
		request: CallRequest,
	): AsyncGenerator<StreamFrame, void, undefined> {
		if (request.signal?.aborted) return;
		const resume = request.resume ?? null;
		let admitted: Admission;
		try {
			admitted = await admit(name, definition, raw, request);
		} catch (error) {
			if (!request.signal?.aborted) yield failure(name, error);
			return;
		}
		if (request.signal?.aborted) return;
		if ("outcome" in admitted) {
			const { outcome } = admitted;
			yield outcome.status === "refused" ? outcome : { status: "failed" };
			return;
		}
		if (resume && !(definition.resumable && isPosition(resume))) {
			yield { status: "unresumable" };
			return;
		}
		const run = resume?.run ?? crypto.randomUUID();
		let at = resume?.at ?? 0;
		const { operation, context, input } = admitted;
		const controller = new AbortController();
		const stop = () => controller.abort();
		request.signal?.addEventListener("abort", stop, { once: true });
		try {
			if (request.signal?.aborted) return;
			let chunks: unknown;
			try {
				chunks = definition.handler({
					input,
					context: definition.kind === "query" ? reading(context) : context,
					submission: null,
					decide,
					signal: controller.signal,
					...(definition.resumable ? { run, after: at } : {}),
				});
			} catch (error) {
				if (!controller.signal.aborted) yield failure(name, error);
				return;
			}
			if (controller.signal.aborted) return;
			if (!isAsyncIterable(chunks)) {
				console.error(
					`[api] ${name} streams, but its handler returned no async iterable: write it as \`async function*\``,
				);
				yield { status: "failed" };
				return;
			}
			yield { status: "opened", run, at };
			if (controller.signal.aborted) return;
			try {
				for await (const chunk of chunks) {
					if (controller.signal.aborted) return;
					const disclosed = await disclose(
						definition,
						operation,
						context,
						request.via,
						chunk,
					);
					if (controller.signal.aborted) return;
					if (disclosed.status !== "done") {
						yield disclosed.status === "refused"
							? disclosed
							: { status: "failed" };
						return;
					}
					at += 1;
					yield { status: "chunk", run, at, chunk: disclosed.result };
					if (controller.signal.aborted) return;
				}
				if (!controller.signal.aborted) yield { status: "ended", run, at };
			} catch (error) {
				if (controller.signal.aborted) return;
				yield resume && error instanceof UnresumableError
					? { status: "unresumable" }
					: failure(name, error);
			}
		} finally {
			request.signal?.removeEventListener("abort", stop);
			controller.abort();
		}
	}

	async function collect(frames: AsyncIterable<StreamFrame>): Promise<Outcome> {
		const chunks: unknown[] = [];
		for await (const frame of frames) {
			switch (frame.status) {
				case "opened":
					break;
				case "chunk":
					chunks.push(frame.chunk);
					break;
				case "ended":
					return { status: "done", result: chunks };
				case "unresumable":
					return { status: "failed" };
				default:
					return frame;
			}
		}
		return { status: "failed" };
	}

	return {
		catalog,
		definition: (name) => definitionNamed(name) ?? null,
		describe,
		exposed: (via) =>
			Object.fromEntries(
				everyDefinition().flatMap(([name, definition]) => {
					const descriptor = readBy(via, definition);
					return descriptor ? [[name, descriptor]] : [];
				}),
			),
		async discover(context, via) {
			const identified = new Map<Step, Promise<Record<string, unknown>>>();
			const identify = (step: Step) => {
				let known = identified.get(step);
				if (!known) {
					known = step.run({ context, input: undefined });
					identified.set(step, known);
				}
				return known;
			};
			const exposed = everyDefinition().filter(([, definition]) =>
				exposedTo(definition, via),
			);
			const callers: { steps: readonly Step[]; asked: OperationInfo[] }[] = [];
			for (const [name, definition] of exposed) {
				const steps = definition.steps.filter((step) => step.identifies);
				const same = callers.find(
					(one) =>
						one.steps.length === steps.length &&
						one.steps.every((step, at) => step === steps[at]),
				);
				const operation = infoOf(name, definition);
				if (same) same.asked.push(operation);
				else callers.push({ steps, asked: [operation] });
			}
			const known = new Set<string>();
			for (const { steps, asked } of callers) {
				let caller = context;
				try {
					for (const step of steps)
						caller = { ...caller, ...(await identify(step)) };
				} catch {
					continue;
				}
				for (const name of await discoverable(asked, caller, via))
					known.add(name);
			}
			return exposed.flatMap(([name, definition]) => {
				const descriptor = known.has(name) ? readBy(via, definition) : null;
				return descriptor ? [{ name, descriptor }] : [];
			});
		},
		async execute(name, input, request) {
			const definition = definitionNamed(name);
			if (!definition || !exposedTo(definition, request.via)) {
				return refusal("unknown", UNKNOWN_OPERATION);
			}
			if (definition.stream) {
				return collect(
					stream(name, definition, input, { ...request, resume: null }),
				);
			}
			try {
				return await run(name, definition, input, request);
			} catch (error) {
				return failure(name, error);
			}
		},
		async *open(name, input, request) {
			const definition = definitionNamed(name);
			if (!definition?.stream || !exposedTo(definition, request.via)) {
				yield refusal("unknown", UNKNOWN_OPERATION);
				return;
			}
			yield* stream(name, definition, input, request);
		},
		nameOf(operation) {
			const definition = (operation as unknown as Record<string, unknown>)[
				DEFINITION
			] as OperationDefinition | undefined;
			return definition ? (names.get(definition) ?? null) : null;
		},
	};
}
