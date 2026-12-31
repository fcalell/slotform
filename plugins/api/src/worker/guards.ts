import type { Context } from "hono";
import type { Outcome, RefusalReason } from "../operation.ts";
import { extractIp, type RateLimitBinding } from "../procedure.ts";

export const RATE_LIMITER_RPC = "RATE_LIMITER_RPC";

export const ORIGINS_VAR = "__slotformOrigins";

/** Check the worker's request limit for the caller's IP address. */
export async function ipLimited(
	c: Context,
	ctx: Record<string, unknown>,
): Promise<boolean> {
	const limiter = (c.env as Record<string, unknown> | null | undefined)?.[
		RATE_LIMITER_RPC
	] as RateLimitBinding | undefined;
	if (!limiter || ctx._devMode) return false;
	const result = await limiter.limit({ key: extractIp(c.req.raw.headers) });
	return !result.success;
}

/** The answer to a call the endpoint turned away before any operation ran: an outcome in the wire's own envelope, so the client reads it as nothing applied. */
export function refused(
	reason: RefusalReason,
	message: string,
	status: number,
): Response {
	const outcome: Outcome = {
		status: "refused",
		refusal: { reason, message, issues: [] },
	};
	return Response.json({ json: outcome }, { status });
}

/** Whether the request comes from a page of a site the app does not list. A raw route that changes state calls it first and answers 403. */
export function isForbiddenOrigin(c: Context): boolean {
	const origin = c.req.header("origin");
	if (!origin) return false;
	const allowed = c.get(ORIGINS_VAR) as string[] | undefined;
	if (allowed?.includes("*")) return false;
	if (!allowed) {
		throw new Error(
			"isForbiddenOrigin: no origin list on this request. Register the middleware with .useAfterContext() (src/worker/middleware.context.ts), not .use().",
		);
	}
	return !allowed.includes(origin);
}
