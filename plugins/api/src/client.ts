import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { OperationDescriptor, Outcome } from "./operation.ts";
import type { CallContext, RouterClient } from "./types.ts";
import {
	SLOTFORM_REVISION_HEADER,
	SLOTFORM_SUBMISSION_HEADER,
} from "./wire.ts";

export type { CallContext, RouterClient } from "./types.ts";

/** What a client call throws when an operation did not answer `done`: the outcome itself, so a caller tells a refusal (nothing applied) from an applied change whose result is unavailable, a failure and an unknown outcome. */
export class OutcomeError extends Error {
	readonly outcome: Exclude<Outcome, { status: "done" }>;
	constructor(
		outcome: Exclude<Outcome, { status: "done" }>,
		options?: ErrorOptions,
	) {
		super(
			outcome.status === "refused"
				? outcome.refusal.message
				: `The operation answered ${outcome.status}`,
			options,
		);
		this.name = "OutcomeError";
		this.outcome = outcome;
	}
}

/** The outcome a call threw, or null when a query's request got no answer (no connection, an aborted request). A mutation's always has one: with no answer it is `unknown`. */
export function outcomeOf(
	error: unknown,
): Exclude<Outcome, { status: "done" }> | null {
	return error instanceof OutcomeError ? error.outcome : null;
}

/** Whether a call refused because its subject is missing or not visible to the caller. */
export function isMissing(error: unknown): boolean {
	const outcome = outcomeOf(error);
	return outcome?.status === "refused" && outcome.refusal.reason === "missing";
}

let registeredApiClient: unknown;

export function registerApiClient(client: unknown): void {
	registeredApiClient = client;
}

export function getRegisteredApiClient(): unknown {
	return registeredApiClient;
}

export interface ClientConfig {
	/** The app's operation descriptors (`SCHEMA` from `virtual:slotform-schema`): each call's method, and the revision a submission carries. */
	schema: Readonly<Record<string, OperationDescriptor>>;
	/** The RPC endpoint (`/rpc` by default). */
	url?: string | (() => string);
	fetch?: typeof globalThis.fetch;
	credentials?: RequestCredentials;
	/** Sent with every request: an object, or a function read on every request that may answer later (a cookie or a key read from the device's secure store). */
	headers?:
		| Record<string, string>
		| (() => Record<string, string> | Promise<Record<string, string>>);
}

function resolveClientUrl(url: string): string {
	if (/^[a-z][a-z\d+\-.]*:\/\//i.test(url)) return url;
	if (typeof location === "undefined") return url;
	return new URL(url, location.origin).toString();
}

function isOutcome(value: unknown): value is Outcome {
	return (
		typeof value === "object" &&
		value !== null &&
		typeof (value as { status?: unknown }).status === "string"
	);
}

async function* chunksOf(
	frames: AsyncIteratorObject<unknown, unknown, void>,
): AsyncGenerator<unknown, void, undefined> {
	for await (const frame of frames) {
		if (!isOutcome(frame)) throw new OutcomeError({ status: "failed" });
		if (frame.status !== "done") throw new OutcomeError(frame);
		yield frame.result;
	}
}

async function opened(
	frames: AsyncIteratorObject<unknown, unknown, void>,
): Promise<AsyncGenerator<unknown, void, undefined>> {
	const first = await frames.next();
	const outcome: unknown = first.done ? undefined : first.value;
	if (!isOutcome(outcome)) {
		await frames.return?.();
		throw new OutcomeError({ status: "failed" });
	}
	if (outcome.status === "done") return chunksOf(frames);
	await frames.return?.();
	throw new OutcomeError(outcome);
}

/** A typed client over the app's RPC endpoint. A call resolves with the operation's result when it answers `done`, and throws an `OutcomeError` carrying any other outcome; a mutation whose request got no answer throws `unknown`, since it may have applied. A stream's call resolves once the server opened it, with an iterator of its chunks that throws an `OutcomeError` when the stream ends on any outcome but `done`; aborting the call's signal or calling `return()` stops it. A mutation is sent under the submission id its call's `context.submission` names, so every retry of one logical submission carries the same id; a call that names none is its own submission. */
export function createClient<TRouter>(
	config: ClientConfig,
): RouterClient<TRouter> {
	const given = config.url ?? "/rpc";
	const urlNow = (): string =>
		resolveClientUrl(typeof given === "function" ? given() : given);
	const baseFetch = config.fetch ?? globalThis.fetch;
	const describe = (path: readonly string[]) => config.schema[path.join(".")];

	const link = new RPCLink<CallContext>({
		url: typeof given === "function" ? urlNow : urlNow(),
		method: (_options, path) =>
			describe(path)?.kind === "query" ? "GET" : "POST",
		headers: async (options, path) => {
			const own =
				typeof config.headers === "function"
					? await config.headers()
					: (config.headers ?? {});
			const descriptor = describe(path);
			return {
				...own,
				...(descriptor
					? { [SLOTFORM_REVISION_HEADER]: descriptor.revision }
					: {}),
				...(descriptor?.kind === "mutation"
					? {
							[SLOTFORM_SUBMISSION_HEADER]:
								options.context.submission ?? crypto.randomUUID(),
						}
					: {}),
			};
		},
		interceptors: [
			async ({ next, path, context }) => {
				const answer = await next().catch((cause: unknown) => {
					if (describe(path)?.kind !== "mutation") throw cause;
					throw new OutcomeError({ status: "unknown" }, { cause });
				});
				if (describe(path)?.stream) {
					return opened(answer as AsyncIteratorObject<unknown, unknown, void>);
				}
				if (!isOutcome(answer)) {
					throw new OutcomeError({ status: "unknown" });
				}
				if (answer.status === "done") {
					if (answer.revision !== undefined) context.revised?.(answer.revision);
					return answer.result;
				}
				throw new OutcomeError(answer);
			},
		],
		fetch: (request, init) =>
			baseFetch(request, {
				...init,
				credentials: config.credentials ?? "include",
			}),
	});

	const client = createORPCClient<RouterClient<TRouter>>(link);

	registerApiClient(client);

	return client;
}
