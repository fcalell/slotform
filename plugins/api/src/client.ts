import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { captureEntityHeaders } from "./query-invalidation.ts";
import type { RouterClient } from "./types.ts";
import { SLOTFORM_NOT_FOUND_HEADER } from "./wire.ts";

export { isNotFound } from "./not-found.ts";
export type { RouterClient } from "./types.ts";

let registeredApiClient: unknown;

export function registerApiClient(client: unknown): void {
	registeredApiClient = client;
}

export function getRegisteredApiClient(): unknown {
	return registeredApiClient;
}

export interface ClientConfig {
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

let operationContext: symbol | undefined;

export function registerOperationContext(symbol: symbol): void {
	operationContext = symbol;
}

const READ_OPERATIONS = new Set(["query", "streamed", "live", "infinite"]);

function methodOf(options: { context: object }): "GET" | "POST" {
	if (operationContext === undefined) return "POST";
	const operation = (
		options.context as Record<symbol, { type?: string } | undefined>
	)[operationContext];
	return operation?.type && READ_OPERATIONS.has(operation.type)
		? "GET"
		: "POST";
}

export function createClient<TRouter>(
	config?: ClientConfig,
): RouterClient<TRouter> {
	const given = config?.url ?? "/rpc";
	const urlNow = (): string =>
		resolveClientUrl(typeof given === "function" ? given() : given);
	const baseFetch = config?.fetch ?? globalThis.fetch;

	const link = new RPCLink({
		url: typeof given === "function" ? urlNow : urlNow(),
		method: methodOf,
		headers: config?.headers,
		fetch: async (request, init) => {
			const response = await baseFetch(request, {
				...init,
				credentials: config?.credentials ?? "include",
			});
			try {
				captureEntityHeaders(
					pathKeyFromRequestUrl(request.url, urlNow()),
					response.headers,
				);
			} catch {}
			if (response.headers.has(SLOTFORM_NOT_FOUND_HEADER)) {
				return new Response(response.body, {
					status: 404,
					statusText: "Not Found",
					headers: response.headers,
				});
			}
			return response;
		},
	});

	const client = createORPCClient<RouterClient<TRouter>>(link);

	if (getRegisteredApiClient() === undefined) {
		registerApiClient(client);
	}

	return client;
}
