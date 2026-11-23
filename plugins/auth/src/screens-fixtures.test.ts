import type { Procedure } from "@slotform/api/types";
import type { Fixtures } from "@slotform/screens/fixtures";
import { z } from "zod";
import type { AuthEndpoints } from "./screens-fixtures.ts";
import { type AuthCallbacks, createAuthEndpoint } from "./worker/index.ts";

// A sign-in flow of the app's own, as its callbacks file lists it: a POST
// that takes a body and a GET that takes a query.
function link() {
	return {
		id: "link",
		endpoints: {
			redeem: createAuthEndpoint(
				"/link/redeem",
				{ method: "POST", body: z.object({ token: z.string() }) },
				async (ctx) => ctx.json({ device: ctx.body.token }),
			),
			status: createAuthEndpoint(
				"/link/status",
				{ method: "GET", query: z.object({ token: z.string() }) },
				async (ctx) => ctx.json({ spent: ctx.query.token === "" }),
			),
		},
	};
}

const callbacks = { plugins: [link()] } satisfies AuthCallbacks;

type Tree = { projects: { list: Procedure<void, string[]> } } & AuthEndpoints<
	typeof callbacks
>;

({
	projects: { list: () => [] },
	link: {
		redeem: ({ token }) => ({ device: token }),
		status: ({ token }) => ({ spent: token === "" }),
	},
}) satisfies Fixtures<Tree>;
// @ts-expect-error a path the plugin does not serve
({ link: { gone: () => ({}) } }) satisfies Fixtures<Tree>;
// @ts-expect-error an answer that departs from the endpoint's result
({ link: { redeem: () => ({ device: 1 }) } }) satisfies Fixtures<Tree>;
({
	// @ts-expect-error the endpoint's body has no such field
	link: { redeem: ({ code }) => ({ device: code }) },
}) satisfies Fixtures<Tree>;

// A callbacks file typed `AuthCallbacks` names no endpoint: the tree is the router's.
({ projects: { list: () => [] } }) satisfies Fixtures<
	Tree & AuthEndpoints<AuthCallbacks>
>;
// @ts-expect-error the router's tree takes no plugin path
({ link: { redeem: () => ({ device: "" }) } }) satisfies Fixtures<
	{
		projects: { list: Procedure<void, string[]> };
	} & AuthEndpoints<AuthCallbacks>
>;
