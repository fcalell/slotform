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
		repeatable: definition.repeatable,
		reads: definition.reads,
		writes: definition.writes,
		records: definition.records,
		lifetime: definition.lifetime,
		maxAge: definition.maxAge,
		expose: definition.expose,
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

function exposedTo(definition: OperationDefinition, via: Via): boolean {
	return via === "direct" || definition.expose[via as Adapter] === true;
}

/** How one call reaches the executor: the adapter's context (the verified caller and the app's services), the path it came by, and for a submission the revision it was made against and its identity. */
export interface CallRequest {
	readonly context: Record<string, unknown>;
	readonly via: Via;
	readonly revision?: string | null;
	readonly submission?: string | null;
}

export interface Executor {
	readonly catalog: Catalog;
	/** The description of `name` this executor serves, with the policy's decision; null when it has none. */
	describe(name: string): OperationDescriptor | null;
	/** The revision a submission to `name` must carry. */
	revision(name: string): string | null;
	/** The operations exposed through `via` that the caller in `context` may discover, with their descriptions. */
	discover(
		context: Record<string, unknown>,
		via: Adapter,
	): Promise<Array<{ name: string; descriptor: OperationDescriptor }>>;
	/** Runs one call through exposure, discovery, the caller's steps, revision, input validation, the subject's steps, authorization, the handler, projection and result validation. Never throws. */
	execute(name: string, input: unknown, request: CallRequest): Promise<Outcome>;
	/** The dotted name of a defined operation. */
	nameOf(operation: Operation): string | null;
}

export function createExecutor(
	catalog: Catalog,
	policy: OperationPolicy | null,
): Executor {
	const policyDecision = policy?.decision ?? null;
	const descriptors = new Map<string, OperationDescriptor | null>();
	const names = new Map<OperationDefinition, string>();
	for (const [name, definition] of catalog) names.set(definition, name);

	const describe = (name: string): OperationDescriptor | null => {
		if (!descriptors.has(name)) {
			const definition = catalog.get(name);
			let descriptor: OperationDescriptor | null = null;
			if (definition) {
				try {
					descriptor = descriptorOf(definition, policyDecision);
				} catch {
					descriptor = null;
				}
			}
			descriptors.set(name, descriptor);
		}
		return descriptors.get(name) ?? null;
	};

	for (const [name, definition] of catalog) {
		if (Object.keys(definition.expose).length === 0) continue;
		try {
			descriptors.set(name, descriptorOf(definition, policyDecision));
		} catch (error) {
			const reason = error instanceof Error ? error.message : String(error);
			throw new Error(`${name}: an exposed operation ${reason}`);
		}
	}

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

	async function run(
		name: string,
		definition: OperationDefinition,
		raw: unknown,
		request: CallRequest,
	): Promise<Outcome> {
		const { via } = request;
		const operation = infoOf(name, definition);
		let context = request.context;
		for (const step of definition.steps) {
			if (step.phase !== "caller") continue;
			context = { ...context, ...(await step.run({ context, input: raw })) };
		}
		if (!(await discoverable(name, definition, context, via))) {
			return refusal("unknown", UNKNOWN_OPERATION);
		}
		const expected = describe(name)?.revision ?? null;
		const given = request.revision ?? null;
		const mustMatch = definition.kind === "mutation" && via === "client";
		if ((given !== null || mustMatch) && given !== expected) {
			return refusal(
				"stale",
				"This was made against an older version of the app. Reload and try again.",
			);
		}
		let input: unknown = raw;
		if (definition.input) {
			const parsed = await definition.input.safeParseAsync(raw);
			if (!parsed.success) {
				return refusal(
					"invalid",
					"Check the highlighted fields",
					issuesOf(parsed.error),
				);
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
				return { status: "failed" };
			}
			return { status: "decision", decision: next.data };
		}
		if (denied) return { status: "refused", refusal: denied };

		let value: unknown;
		try {
			value = await definition.handler({
				input,
				context,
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

	return {
		catalog,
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
			for (const [name, definition] of catalog) {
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
				const descriptor = describe(name);
				if (descriptor) found.push({ name, descriptor });
			}
			return found;
		},
		async execute(name, input, request) {
			const definition = catalog.get(name);
			if (!definition || !exposedTo(definition, request.via)) {
				return refusal("unknown", UNKNOWN_OPERATION);
			}
			try {
				return await run(name, definition, input, request);
			} catch (error) {
				if (error instanceof RefusalError) {
					return { status: "refused", refusal: error.refusal };
				}
				console.error(`[api] ${name} failed before it ran:`, error);
				return { status: "failed" };
			}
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
