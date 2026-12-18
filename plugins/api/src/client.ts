import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { OperationDescriptor, Outcome } from "./operation.ts";
import { captureEntityHeaders } from "./query-invalidation.ts";
import type { RouterClient } from "./types.ts";
import {
	SLOTFORM_REVISION_HEADER,
	SLOTFORM_SUBMISSION_HEADER,
} from "./wire.ts";

export type { RouterClient } from "./types.ts";

/** What a client call throws when an operation did not answer `done`: the outcome itself, so a caller tells a refusal (nothing applied) from an applied change whose result is unavailable, a failure and an unknown outcome. */
export class OutcomeError extends Error {
	readonly outcome: Exclude<Outcome, { status: "done" }>;
	constructor(outcome: Exclude<Outcome, { status: "done" }>) {
		super(
			outcome.status === "refused"
				? outcome.refusal.message
				: `The operation answered ${outcome.status}`,
		);
		this.name = "OutcomeError";
		this.outcome = outcome;
	}
}

/** The outcome a call threw, or null when it threw before reaching the server (no connection, an aborted request), which leaves a mutation unknown. */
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

function pathKeyFromRequestUrl(requestUrl: string, base: string): string {
	const basePath = new URL(base, "http://slotform.invalid").pathname;
	const path = new URL(requestUrl, "http://slotform.invalid").pathname;
	const trimmedBase = basePath.replace(/^\/|\/$/g, "");
	const trimmedPath = path.replace(/^\/|\/$/g, "");
	return trimmedPath.startsWith(trimmedBase)
		? trimmedPath.slice(trimmedBase.length).replace(/^\/+/, "")
		: trimmedPath;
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

/** A typed client over the app's RPC endpoint. A call resolves with the operation's result when it answers `done`, and throws an `OutcomeError` carrying any other outcome. */
export function createClient<TRouter>(
	config: ClientConfig,
): RouterClient<TRouter> {
	const given = config.url ?? "/rpc";
	const urlNow = (): string =>
		resolveClientUrl(typeof given === "function" ? given() : given);
	const baseFetch = config.fetch ?? globalThis.fetch;
	const describe = (path: readonly string[]) => config.schema[path.join(".")];

	const link = new RPCLink({
		url: typeof given === "function" ? urlNow : urlNow(),
		method: (_options, path) =>
			describe(path)?.kind === "query" ? "GET" : "POST",
		headers: async (_options, path) => {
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
					? { [SLOTFORM_SUBMISSION_HEADER]: crypto.randomUUID() }
					: {}),
			};
		},
		interceptors: [
			async ({ next }) => {
				const outcome = await next();
				if (!isOutcome(outcome)) {
					throw new OutcomeError({ status: "unknown" });
				}
				if (outcome.status === "done") return outcome.result;
				throw new OutcomeError(outcome);
			},
		],
		fetch: async (request, init) => {
			const response = await baseFetch(request, {
				...init,
				credentials: config.credentials ?? "include",
			});
			try {
				captureEntityHeaders(
					pathKeyFromRequestUrl(request.url, urlNow()),
					response.headers,
				);
			} catch {}
			return response;
		},
	});

	const client = createORPCClient<RouterClient<TRouter>>(link);

	if (getRegisteredApiClient() === undefined) {
		registerApiClient(client);
	}

	return client;
}
