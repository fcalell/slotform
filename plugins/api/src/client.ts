import { createORPCClient, ORPCError } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type {
	ClientDescriptor,
	OperationDescriptor,
	Outcome,
	StreamChunk,
	StreamFrame,
	StreamPosition,
} from "./operation.ts";
import type { CallContext, RouterClient } from "./types.ts";
import {
	SLOTFORM_RESUME_HEADER,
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

/** Why a stream stopped short of its end: `cut`, the connection ended first; `gap`, chunks after `position` never arrived; `unresumable`, the server cannot continue the run asked for. */
export type StreamBreak = "cut" | "gap" | "unresumable";

/** What a stream's iterator, or the call that opens it, throws when the chunks read are not the whole run. A `cut` or a `gap` may continue with `context.resume: error.position` where the operation's descriptor is `resumable`; otherwise, and always when `unresumable`, drop the chunks held and open the stream again. */
export class StreamBrokenError extends Error {
	readonly reason: StreamBreak;
	readonly position: StreamPosition;
	constructor(
		reason: StreamBreak,
		position: StreamPosition,
		options?: ErrorOptions,
	) {
		super(`The stream broke after chunk ${position.at}: ${reason}`, options);
		this.name = "StreamBrokenError";
		this.reason = reason;
		this.position = position;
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
	/** Pass the app's generated `SCHEMA` from `virtual:slotform-schema` or full operation descriptors keyed by dotted name. */
	schema: Readonly<Record<string, ClientDescriptor | OperationDescriptor>>;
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

function toldBy(cause: unknown): Exclude<Outcome, { status: "done" }> | null {
	if (!(cause instanceof ORPCError)) return null;
	const body = (cause.data as { body?: unknown } | undefined)?.body;
	return isOutcome(body) && body.status === "refused" ? body : null;
}

type Frames = AsyncIteratorObject<StreamFrame, unknown, void>;

function stopped(frame: StreamFrame | undefined, position: StreamPosition) {
	if (frame?.status === "refused" || frame?.status === "failed") {
		return new OutcomeError(frame);
	}
	return frame?.status === "unresumable"
		? new StreamBrokenError("unresumable", position)
		: new OutcomeError({ status: "failed" });
}

async function* chunksOf(
	frames: Frames,
	from: StreamPosition,
	signal: AbortSignal | undefined,
): AsyncGenerator<StreamChunk, void, undefined> {
	let position = from;
	try {
		while (true) {
			let next: IteratorResult<StreamFrame, unknown>;
			try {
				next = await frames.next();
			} catch (cause) {
				if (signal?.aborted) throw cause;
				throw new StreamBrokenError("cut", position, { cause });
			}
			if (next.done) {
				if (signal?.aborted) return;
				throw new StreamBrokenError("cut", position);
			}
			const frame = next.value;
			if (frame.status !== "chunk" && frame.status !== "ended") {
				throw stopped(frame, position);
			}
			const { run, at } = frame;
			const due = position.at + (frame.status === "chunk" ? 1 : 0);
			if (run !== position.run || at > due) {
				throw new StreamBrokenError("gap", position);
			}
			if (frame.status === "ended") {
				if (at === due) return;
				throw new StreamBrokenError("gap", position);
			}
			if (at < due) continue;
			position = { run, at };
			yield frame;
		}
	} finally {
		await frames.return?.();
	}
}

async function opened(
	frames: Frames,
	resume: StreamPosition | undefined,
	signal: AbortSignal | undefined,
): Promise<AsyncGenerator<StreamChunk, void, undefined>> {
	const from = resume ?? { run: "", at: 0 };
	try {
		const first = await frames.next();
		const frame = first.done ? undefined : first.value;
		if (frame?.status !== "opened") throw stopped(frame, from);
		const { run, at } = frame;
		if (resume ? run !== resume.run || at !== resume.at : at !== 0) {
			throw new StreamBrokenError("unresumable", from);
		}
		const chunks = chunksOf(frames, { run, at }, signal);
		const finish = chunks.return.bind(chunks);
		chunks.return = async (value) => {
			await frames.return?.();
			return finish(value);
		};
		return chunks;
	} catch (error) {
		await frames.return?.();
		throw error;
	}
}

/** A typed client over the app's RPC endpoint. A call resolves with the operation's result when it answers `done`, and throws an `OutcomeError` carrying any other outcome; a mutation whose request got no answer throws `unknown`, since it may have applied. A stream's call resolves once the server opened it, with an iterator of its chunks at their positions, each once and in order, that throws an `OutcomeError` when the stream ends in a refusal or a failure and a `StreamBrokenError` when it stops short; aborting the call's signal or calling `return()` stops it. A mutation is sent under the submission id its call's `context.submission` names, so every retry of one logical submission carries the same id; a call that names none is its own submission. */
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
				...(descriptor?.stream && options.context.resume
					? {
							[SLOTFORM_RESUME_HEADER]: `${options.context.resume.run}:${options.context.resume.at}`,
						}
					: {}),
			};
		},
		interceptors: [
			async ({ next, path, context, signal }) => {
				const answer = await next().catch((cause: unknown) => {
					const told = toldBy(cause);
					if (told) throw new OutcomeError(told, { cause });
					if (describe(path)?.kind !== "mutation") throw cause;
					throw new OutcomeError({ status: "unknown" }, { cause });
				});
				if (describe(path)?.stream) {
					return opened(answer as Frames, context.resume, signal);
				}
				if (!isOutcome(answer)) {
					throw new OutcomeError({
						status: describe(path)?.kind === "query" ? "failed" : "unknown",
					});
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
