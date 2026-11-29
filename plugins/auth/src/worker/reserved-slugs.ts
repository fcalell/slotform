import type { BetterAuthPlugin } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";

const ORGANIZATION_SLUG_RESERVED = "ORGANIZATION_SLUG_RESERVED";

export function refuseReservedSlug(
	reserved: ReadonlySet<string>,
	slug: unknown,
): void {
	if (typeof slug !== "string" || !reserved.has(slug)) return;
	const message = `The address /${slug} is reserved. Choose another.`;
	throw new APIError("BAD_REQUEST", {
		code: ORGANIZATION_SLUG_RESERVED,
		message,
		fieldErrors: { slug: message },
	});
}

export function reservedSlugCheck(
	reserved: ReadonlySet<string>,
): BetterAuthPlugin {
	return {
		id: "reserved-slugs",
		hooks: {
			before: [
				{
					matcher: (ctx) => ctx.path === "/organization/check-slug",
					handler: createAuthMiddleware(async (ctx) =>
						refuseReservedSlug(reserved, ctx.body?.slug),
					),
				},
			],
		},
	};
}
