import {
	defineRequestState,
	runWithRequestState,
} from "@better-auth/core/context";
import type { BetterAuthPlugin } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";

export interface Caller {
	user: object;
	session: object;
}

const heldCaller = defineRequestState<Caller | null>(() => null);

export async function asCaller<R>(
	caller: Caller,
	run: () => Promise<R>,
): Promise<R> {
	return await runWithRequestState(
		new WeakMap([[heldCaller.ref, caller]]),
		run,
	);
}

export const callerSession: BetterAuthPlugin = {
	id: "caller-session",
	hooks: {
		before: [
			{
				matcher: (ctx) => ctx.request === undefined,
				handler: createAuthMiddleware(async () => {
					const caller = await heldCaller.get();
					if (caller) return { context: { context: { session: caller } } };
				}),
			},
		],
	},
};
