import { STILL_AUTHORIZED_PATH } from "@slotform/api/wire";
import type { NodeWorker } from "./worker.ts";
export interface ConnectionSession {
	user: Record<string, unknown>;
	session: Record<string, unknown>;
}

export interface UpgradeCaller {
	session: ConnectionSession | null;
	recheck: (() => Promise<ConnectionSession | null>) | null;
}

const AUTH_PREFIX = "/api/auth";

export function hasAuth(workerPaths: readonly string[]): boolean {
	return workerPaths.includes(AUTH_PREFIX);
}

type WsUpgradeDecision =
	| { allow: true; session: ConnectionSession | null }
	| { allow: false; reason: "origin" | "session" };

export function wsUpgradeDecision(input: {
	origin: string | null;
	originAllowed: boolean;
	bearer: boolean;
	authConfigured: boolean;
	session: ConnectionSession | null;
}): WsUpgradeDecision {
	const named =
		input.origin === null
			? input.bearer && input.authConfigured
			: input.originAllowed;
	if (!named) return { allow: false, reason: "origin" };
	if (input.authConfigured && input.session === null) {
		return { allow: false, reason: "session" };
	}
	return { allow: true, session: input.session };
}

async function workerAllowsOrigin(
	worker: NodeWorker | null,
	env: unknown,
	url: URL,
	origin: string,
): Promise<boolean> {
	if (!worker) return false;
	try {
		const response = await worker.fetch(
			new Request(url, {
				method: "OPTIONS",
				headers: {
					origin,
					"access-control-request-method": "GET",
				},
			}),
			env,
			undefined,
		);
		const allowed = response.headers.get("access-control-allow-origin");
		return allowed === "*" || allowed === origin;
	} catch {
		return false;
	}
}

function forwarded(request: Request, credentials: readonly string[]): Headers {
	const headers = new Headers({ accept: "application/json" });
	for (const name of credentials) {
		const value = request.headers.get(name);
		if (value !== null) headers.set(name, value);
	}
	return headers;
}

const REFUSED = new Set([401, 403]);

async function readJson(
	worker: NodeWorker,
	env: unknown,
	url: URL,
	headers: Headers,
): Promise<Record<string, unknown> | null> {
	const response = await worker.fetch(
		new Request(url, { headers }),
		env,
		undefined,
	);
	if (REFUSED.has(response.status)) return null;
	if (!response.ok)
		throw new Error(`${url.pathname} answered ${response.status}`);
	const body: unknown = await response.json();
	return isRecord(body) ? body : null;
}

async function currentSession(
	worker: NodeWorker | null,
	env: unknown,
	base: string,
	headers: Headers,
): Promise<ConnectionSession | null> {
	if (!worker) return null;
	const body = await readJson(
		worker,
		env,
		new URL(`${AUTH_PREFIX}${STILL_AUTHORIZED_PATH}`, base),
		headers,
	);
	if (!body || !isRecord(body.user) || !isRecord(body.session)) return null;
	return { user: body.user, session: body.session };
}

async function workerSession(
	worker: NodeWorker | null,
	env: unknown,
	request: Request,
	credentials: readonly string[],
): Promise<ConnectionSession | null> {
	return currentSession(
		worker,
		env,
		request.url,
		forwarded(request, credentials),
	).catch(() => null);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function trustedOrigin(options: {
	worker: NodeWorker | null;
	env: unknown;
	listenerOrigin: string | null;
	request: Request;
}): Promise<boolean | null> {
	const { worker, env, listenerOrigin, request } = options;
	const origin = request.headers.get("origin");
	if (origin === null) return null;
	if (listenerOrigin !== null) return origin === listenerOrigin;
	return workerAllowsOrigin(worker, env, new URL(request.url), origin);
}

const BEARER_ONLY = ["authorization"] as const;
const EVERY_CREDENTIAL = ["cookie", "authorization"] as const;
const READS = new Set(["GET", "HEAD"]);

export async function authorizeUpgrade(options: {
	worker: NodeWorker | null;
	env: unknown;
	listenerOrigin: string | null;
	authConfigured: boolean;
	request: Request;
}): Promise<
	| { allow: true; caller: UpgradeCaller }
	| { allow: false; reason: "origin" | "session" }
> {
	const { worker, env, authConfigured, request } = options;
	const origin = request.headers.get("origin");
	const bearer = /^bearer\s/i.test(request.headers.get("authorization") ?? "");
	const originAllowed = (await trustedOrigin(options)) === true;
	const named = origin === null ? bearer : originAllowed;
	const headers = forwarded(
		request,
		origin === null ? BEARER_ONLY : EVERY_CREDENTIAL,
	);
	const recheck = () => currentSession(worker, env, request.url, headers);
	const decision = wsUpgradeDecision({
		origin,
		originAllowed,
		bearer,
		authConfigured,
		session: named && authConfigured ? await recheck().catch(() => null) : null,
	});
	if (!decision.allow) return decision;
	return {
		allow: true,
		caller: {
			session: decision.session,
			recheck: decision.session === null ? null : recheck,
		},
	};
}

export async function mountSession(options: {
	worker: NodeWorker | null;
	env: unknown;
	listenerOrigin: string | null;
	request: Request;
}): Promise<ConnectionSession | null> {
	const { worker, env, request } = options;
	const trusted = await trustedOrigin(options);
	const cookies =
		trusted === true || (trusted === null && READS.has(request.method));
	return workerSession(
		worker,
		env,
		request,
		cookies ? EVERY_CREDENTIAL : BEARER_ONLY,
	);
}
