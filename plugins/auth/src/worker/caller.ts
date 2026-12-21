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

type Delivery = () => unknown;

const heldDeliveries = defineRequestState<Delivery[] | null>(() => null);

export async function asCaller<R>(
	caller: Caller,
	run: () => Promise<R>,
	deliveries: Delivery[] | null = null,
): Promise<R> {
	return await runWithRequestState(
		new WeakMap<object, unknown>([
			[heldCaller.ref, caller],
			[heldDeliveries.ref, deliveries],
		]),
		run,
	);
}

export async function deliver(send: Delivery): Promise<void> {
	const held = await heldDeliveries.get();
	if (held) held.push(send);
	else await send();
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
