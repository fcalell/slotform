import type { z } from "zod";
import {
	type Adapter,
	decide,
	type Issue,
	isDecision,
	type OperationDescriptor,
	type OperationInfo,
	type OperationPolicy,
	type Outcome,
	type ProvidedOperations,
	type Refusal,
	RefusalError,
	type Via,
} from "./operation.ts";
import {
	DEFINITION,
	definitionOf,
	type OperationDefinition,
	type Step,
} from "./procedure.ts";
import { describeSchema } from "./schema.ts";
import type { Operation } from "./types.ts";

const NAME_SEGMENT = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

/** Every operation of a composed router by dotted name. */
export type Catalog = ReadonlyMap<string, OperationDefinition>;

function refusal(
	reason: Refusal["reason"],
	message: string,
	issues: readonly Issue[] = [],
): Outcome<never, never> {
	return { status: "refused", refusal: { reason, message, issues } };
}

const UNKNOWN_OPERATION = "No such operation";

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

export function infoOf(
	name: string,
	definition: OperationDefinition,
): OperationInfo {
	return {
		name,
		kind: definition.kind,
		expose: definition.expose,
		scope: definition.scope,
		paging: definition.paging,
		repeatable: definition.repeatable,
	};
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

function canonical(value: unknown): string {
	if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
	if (typeof value === "object" && value !== null) {
		const entries = Object.entries(value)
			.filter(([, child]) => child !== undefined)
			.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
		return `{${entries.map(([key, child]) => `${JSON.stringify(key)}:${canonical(child)}`).join(",")}}`;
	}
	return JSON.stringify(value);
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
	const decision = own && policy ? { anyOf: [own, policy] } : (own ?? policy);
	return {
		kind: definition.kind,
		summary: definition.summary,
		input,
		output,
		decision,
		scope: definition.scope,
		paging: definition.paging,
		stream: definition.stream,
		repeatable: definition.repeatable,
		reads: definition.reads,
		writes: definition.writes,
		records: definition.records,
		lifetime: definition.lifetime,
		maxAge: definition.maxAge,
		expose: definition.expose,
		revisionField: definition.revisionField,
		revision: fnv1a64(
			canonical({ kind: definition.kind, scope: definition.scope, input }),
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

function failure(name: string, error: unknown): Outcome {
	if (error instanceof RefusalError) {
		return { status: "refused", refusal: error.refusal };
	}
	console.error(`[api] ${name} failed:`, error);
	return { status: "failed" };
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
	return via === "direct" || definition.expose[via as Adapter] === true;
}

/** How one call reaches the executor: the adapter's context (the verified caller and the app's services), the path it came by, and for a submission the revision it was made against and its identity. */
export interface CallRequest {
	readonly context: Record<string, unknown>;
	readonly via: Via;
	readonly revision?: string | null;
	readonly submission?: string | null;
	/** Ends a stream: its handler's signal aborts and no further chunk is sent. */
	readonly signal?: AbortSignal;
}

export interface Executor {
	readonly catalog: Catalog;
	/** The definition `name` names now: a route's, or one the app provides at run time; null when neither serves it. */
	definition(name: string): OperationDefinition | null;
	/** The description of `name` this executor serves, with the policy's decision; null when it has none. */
	describe(name: string): OperationDescriptor | null;
	/** The revision a submission to `name` must carry. */
	revision(name: string): string | null;
	/** The operations exposed through `via` that the caller in `context` may discover, with their descriptions. */
	discover(
		context: Record<string, unknown>,
		via: Adapter,
	): Promise<Array<{ name: string; descriptor: OperationDescriptor }>>;
	/** Runs one call through exposure, discovery, the caller's steps, revision, input validation, the subject's steps, authorization, the handler, projection and result validation. A stream's call collects its chunks into one result. Never throws. */
	execute(name: string, input: unknown, request: CallRequest): Promise<Outcome>;
	/** Runs one stream through the same pipeline: its first frame is the opening outcome (`done` with a null result once every check before the handler passed), then one `done` frame per chunk, each projected and validated as a result is. A frame that is not `done` ends it; so does the request's signal. Never throws. */
	open(
		name: string,
		input: unknown,
		request: CallRequest,
	): AsyncGenerator<Outcome, void, undefined>;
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
	const descriptors = new WeakMap<
		OperationDefinition,
		OperationDescriptor | null
	>();
	const names = new Map<OperationDefinition, string>();
	for (const [name, definition] of catalog) names.set(definition, name);

	const described = (
		definition: OperationDefinition,
	): OperationDescriptor | null => {
		if (!descriptors.has(definition)) {
			let descriptor: OperationDescriptor | null = null;
			try {
				descriptor = descriptorOf(definition, policyDecision);
			} catch {
				descriptor = null;
			}
			descriptors.set(definition, descriptor);
		}
		return descriptors.get(definition) ?? null;
	};

	for (const [name, definition] of catalog) {
		if (Object.keys(definition.expose).length === 0) continue;
		try {
			descriptors.set(definition, descriptorOf(definition, policyDecision));
		} catch (error) {
			const reason = error instanceof Error ? error.message : String(error);
			throw new Error(`${name}: an exposed operation ${reason}`);
		}
	}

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
						...(described(definition) === null
							? ["its input, result or decision has no JSON Schema form"]
							: []),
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
		name: string,
		definition: OperationDefinition,
		context: Record<string, unknown>,
		via: Via,
	): Promise<boolean> => {
		if (!exposedTo(definition, via)) return false;
		if (!policy?.discover) return true;
		return policy.discover({
			operation: infoOf(name, definition),
			context,
			via,
		});
	};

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
		if (!(await discoverable(name, definition, context, via))) {
			return { outcome: refusal("unknown", UNKNOWN_OPERATION) };
		}
		const expected = described(definition)?.revision ?? null;
		const given = request.revision ?? null;
		const mustMatch = definition.kind === "mutation" && via === "client";
		if (
			(given !== null || mustMatch) &&
			given !== expected &&
			!definition.settles
		) {
			return {
				outcome: refusal(
					"stale",
					"This was made against an older version of the app. Reload and try again.",
				),
			};
		}
		let input: unknown = raw;
		if (definition.input) {
			const parsed = await definition.input.safeParseAsync(raw);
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
		const field = definition.revisionField;
		if (field !== null) {
			const current = await revisionOf(definition, context, input);
			if (current === undefined) return { outcome: { status: "failed" } };
			if (current === null) {
				return { outcome: refusal("missing", "This no longer exists.") };
			}
			if ((input as Record<string, unknown>)[field] !== current) {
				return {
					outcome: refusal(
						"conflict",
						"This changed since you read it. Review the latest and try again.",
					),
				};
			}
		}
		return { operation, context, input };
	}

	async function revisionOf(
		definition: OperationDefinition,
		context: Record<string, unknown>,
		input: unknown,
	): Promise<string | null | undefined> {
		const [target] = Object.entries(definition.records);
		if (!target || !policy?.revision) {
			console.error(
				"[api] an operation declares `revisionField` and the policy has no `revision` reader for its target",
			);
			return undefined;
		}
		const [entity, idField] = target;
		return policy.revision({
			entity,
			id: (input as Record<string, unknown>)[idField],
			context,
		});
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
			});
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

		const disclosed = await disclose(
			definition,
			operation,
			context,
			request.via,
			value,
		);
		if (disclosed.status !== "done" || definition.revisionField === null)
			return disclosed;
		try {
			const revision = await revisionOf(definition, context, input);
			return typeof revision === "string"
				? { ...disclosed, revision }
				: disclosed;
		} catch (error) {
			console.error(
				`[api] ${name}: reading the revision it left failed:`,
				error,
			);
			return disclosed;
		}
	}

	async function* stream(
		name: string,
		definition: OperationDefinition,
		raw: unknown,
		request: CallRequest,
	): AsyncGenerator<Outcome, void, undefined> {
		let admitted: Admission;
		try {
			admitted = await admit(name, definition, raw, request);
		} catch (error) {
			yield failure(name, error);
			return;
		}
		if ("outcome" in admitted) {
			yield admitted.outcome;
			return;
		}
		const { operation, context, input } = admitted;
		const controller = new AbortController();
		const stop = () => controller.abort();
		request.signal?.addEventListener("abort", stop, { once: true });
		try {
			let chunks: unknown;
			try {
				chunks = definition.handler({
					input,
					context: definition.kind === "query" ? reading(context) : context,
					submission: null,
					decide,
					signal: controller.signal,
				});
			} catch (error) {
				yield failure(name, error);
				return;
			}
			if (!isAsyncIterable(chunks)) {
				console.error(
					`[api] ${name} streams, but its handler returned no async iterable: write it as \`async function*\``,
				);
				yield { status: "failed" };
				return;
			}
			yield { status: "done", result: null };
			try {
				for await (const chunk of chunks) {
					const frame = await disclose(
						definition,
						operation,
						context,
						request.via,
						chunk,
					);
					yield frame;
					if (frame.status !== "done") return;
				}
			} catch (error) {
				yield failure(name, error);
			}
		} finally {
			request.signal?.removeEventListener("abort", stop);
			controller.abort();
		}
	}

	async function collect(frames: AsyncIterable<Outcome>): Promise<Outcome> {
		const chunks: unknown[] = [];
		let opened = false;
		for await (const frame of frames) {
			if (frame.status !== "done") return frame;
			if (opened) chunks.push(frame.result);
			opened = true;
		}
		return { status: "done", result: chunks };
	}

	return {
		catalog,
		definition: (name) => definitionNamed(name) ?? null,
		describe,
		revision: (name) => describe(name)?.revision ?? null,
		async discover(context, via) {
			const found: Array<{ name: string; descriptor: OperationDescriptor }> =
				[];
			const identified = new Map<Step, Promise<Record<string, unknown>>>();
			const identify = (step: Step) => {
				let known = identified.get(step);
				if (!known) {
					known = step.run({ context, input: undefined });
					identified.set(step, known);
				}
				return known;
			};
			for (const [name, definition] of everyDefinition()) {
				if (!exposedTo(definition, via)) continue;
				let caller = context;
				try {
					for (const step of definition.steps) {
						if (!step.identifies) continue;
						caller = { ...caller, ...(await identify(step)) };
					}
					if (!(await discoverable(name, definition, caller, via))) continue;
				} catch {
					continue;
				}
				const descriptor = described(definition);
				if (descriptor) found.push({ name, descriptor });
			}
			return found;
		},
		async execute(name, input, request) {
			const definition = definitionNamed(name);
			if (!definition || !exposedTo(definition, request.via)) {
				return refusal("unknown", UNKNOWN_OPERATION);
			}
			if (definition.stream) {
				return collect(stream(name, definition, input, request));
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

/** What `slotform generate` writes to `.slotform/schema.ts`: each operation exposed to the client, by dotted name, as its descriptor. Throws naming each operation that cannot be served. */
export function clientSchema(
	router: unknown,
): Record<string, OperationDescriptor> {
	const out: Record<string, OperationDescriptor> = {};
	for (const [name, definition] of catalogOf(router)) {
		if (definition.expose.client !== true) continue;
		try {
			out[name] = descriptorOf(definition);
		} catch (error) {
			const reason = error instanceof Error ? error.message : String(error);
			throw new Error(`${name}: ${reason}`);
		}
	}
	return out;
}
