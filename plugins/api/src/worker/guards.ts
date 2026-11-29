import type { Context } from "hono";
import { extractIp, type RateLimitBinding } from "../procedure.ts";

export const RATE_LIMITER_RPC = "RATE_LIMITER_RPC";

export const ORIGINS_VAR = "__slotformOrigins";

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
