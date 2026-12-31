import type { RateLimitBinding } from "@slotform/api/procedure";
import { CLIENT_IP_HEADER } from "../wire.ts";
import { emailKey } from "./email-key.ts";

export function tooManyRequests(): Response {
	return new Response(JSON.stringify({ code: "TOO_MANY_REQUESTS" }), {
		status: 429,
		headers: { "content-type": "application/json" },
	});
}

export type AuthRateLimiter = {
	ip?: RateLimitBinding;
	email?: RateLimitBinding;
};

const EMAIL_SEND_SUFFIXES = [
	"/email-otp/send-verification-otp",
	"/sign-in/magic-link",
];

async function readRequestEmail(request: Request): Promise<string | null> {
	try {
		const body: unknown = await request.clone().json();
		if (body && typeof body === "object" && "email" in body) {
			const email = body.email;
			if (typeof email === "string" && email.length > 0) return email;
		}
	} catch {}
	return null;
}

export async function checkRateLimit(
	request: Request,
	url: URL,
	rateLimiter: AuthRateLimiter | undefined,
): Promise<Response | null> {
	if (!rateLimiter) return null;

	if (rateLimiter.ip) {
		const ip = request.headers.get(CLIENT_IP_HEADER) ?? "unknown";
		const result = await rateLimiter.ip.limit({ key: ip });
		if (!result.success) return tooManyRequests();
	}

	if (
		rateLimiter.email &&
		EMAIL_SEND_SUFFIXES.some((suffix) => url.pathname.endsWith(suffix))
	) {
		const email = await readRequestEmail(request);
		if (email) {
			const result = await rateLimiter.email.limit({ key: emailKey(email) });
			if (!result.success) return tooManyRequests();
		}
	}

	return null;
}
