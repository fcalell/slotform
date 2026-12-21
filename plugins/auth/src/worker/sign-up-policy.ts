import type { BetterAuthPlugin } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";

const SIGN_UP_CLOSED = "SIGN_UP_CLOSED";
const SIGN_UP_CLOSED_MESSAGE =
	"Sign-up is closed. Ask for an invitation to join.";

export interface PolicyAdapter {
	findMany<T>(args: {
		model: string;
		where: { field: string; value: unknown }[];
	}): Promise<T[]>;
	delete(args: {
		model: string;
		where: { field: string; value: unknown }[];
	}): Promise<void>;
}

export interface Admission {
	owner: string;
	invitations: boolean;
}

async function invited(
	adapter: PolicyAdapter,
	email: string,
): Promise<boolean> {
	const invitations = await adapter.findMany<{ expiresAt: Date | number }>({
		model: "invitation",
		where: [
			{ field: "email", value: email },
			{ field: "status", value: "pending" },
		],
	});
	return invitations.some((i) => new Date(i.expiresAt).getTime() > Date.now());
}

async function admits(
	adapter: PolicyAdapter,
	admission: Admission,
	email: string,
): Promise<boolean> {
	const address = email.toLowerCase();
	if (address === admission.owner.toLowerCase()) return true;
	return admission.invitations && (await invited(adapter, address));
}

function signUpClosed(): APIError {
	return new APIError("FORBIDDEN", {
		code: SIGN_UP_CLOSED,
		message: SIGN_UP_CLOSED_MESSAGE,
	});
}

export function signUpPolicy(
	admission: Admission,
	adapterOf: () => Promise<PolicyAdapter>,
): {
	plugin: BetterAuthPlugin;
	beforeCreate: (user: { email: string }) => Promise<void>;
	afterCreate: (user: { id: string; email: string }) => Promise<void>;
} {
	const refuse = async (email: unknown): Promise<void> => {
		if (typeof email !== "string") return;
		const adapter = await adapterOf();
		const existing = await adapter.findMany<{ id: string }>({
			model: "user",
			where: [{ field: "email", value: email.toLowerCase() }],
		});
		if (existing.length > 0) return;
		if (!(await admits(adapter, admission, email))) throw signUpClosed();
	};
	return {
		beforeCreate: async (user) => {
			if (!(await admits(await adapterOf(), admission, user.email))) {
				throw signUpClosed();
			}
		},
		afterCreate: async (user) => {
			const adapter = await adapterOf();
			if (await admits(adapter, admission, user.email)) return;
			await adapter.delete({
				model: "user",
				where: [{ field: "id", value: user.id }],
			});
			throw signUpClosed();
		},
		plugin: {
			id: "sign-up-policy",
			hooks: {
				before: [
					{
						matcher: (ctx) =>
							(ctx.path === "/email-otp/send-verification-otp" &&
								ctx.body?.type === "sign-in") ||
							ctx.path === "/sign-in/magic-link",
						handler: createAuthMiddleware(async (ctx) =>
							refuse(ctx.body?.email),
						),
					},
				],
			},
		},
	};
}
