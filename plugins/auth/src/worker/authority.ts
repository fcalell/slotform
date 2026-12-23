import { channel } from "node:diagnostics_channel";
import { defineRequestState } from "@better-auth/core/context";
import {
	AUTHORITY_LOST_CHANNEL,
	type AuthorityLoss,
	STILL_AUTHORIZED_PATH,
} from "@slotform/api/wire";
import type { BetterAuthPlugin } from "better-auth";
import {
	APIError,
	createAuthEndpoint,
	createAuthMiddleware,
	getSessionFromCtx,
	isAPIError,
} from "better-auth/api";

const lost = channel(AUTHORITY_LOST_CHANNEL);

export function publishAuthorityLoss(loss: AuthorityLoss): void {
	if (lost.hasSubscribers) lost.publish(loss);
}

export interface MemberAdapter {
	findMany<T>(args: {
		model: string;
		where: { field: string; value: unknown }[];
	}): Promise<T[]>;
}

interface Organization {
	id: string;
}

interface MemberRef {
	userId: string;
	organizationId: string;
}

const deletedMembers = defineRequestState<string[]>(() => []);

function membershipEnded(member: MemberRef): void {
	publishAuthorityLoss({
		kind: "membership",
		userId: member.userId,
		organizationId: member.organizationId,
	});
}

export function membershipLoss(adapter: () => Promise<MemberAdapter>) {
	const plugin: BetterAuthPlugin = {
		id: "membership-loss",
		hooks: {
			after: [
				{
					matcher: (ctx) => ctx.path === "/organization/leave",
					handler: createAuthMiddleware(async (ctx) => {
						const left = ctx.context.returned as Partial<MemberRef> | undefined;
						if (isAPIError(left) || !left?.organizationId || !left.userId) {
							return;
						}
						membershipEnded({
							userId: left.userId,
							organizationId: left.organizationId,
						});
					}),
				},
			],
		},
	};
	return {
		plugin,
		afterRemoveMember: async ({ member }: { member: MemberRef }) =>
			membershipEnded(member),
		beforeDeleteOrganization: async ({
			organization,
		}: {
			organization: Organization;
		}) => {
			const members = await (await adapter()).findMany<MemberRef>({
				model: "member",
				where: [{ field: "organizationId", value: organization.id }],
			});
			await deletedMembers.set(members.map((member) => member.userId));
		},
		afterDeleteOrganization: async ({
			organization,
		}: {
			organization: Organization;
		}) => {
			for (const userId of await deletedMembers.get()) {
				membershipEnded({ userId, organizationId: organization.id });
			}
		},
	};
}

export function stillAuthorized(
	organizations: ((userId: string) => Promise<{ id: string }[]>) | null,
): BetterAuthPlugin {
	return {
		id: "still-authorized",
		endpoints: {
			stillAuthorized: createAuthEndpoint(
				STILL_AUTHORIZED_PATH,
				{ method: "GET" },
				async (ctx) => {
					const caller = await getSessionFromCtx(ctx, {
						disableCookieCache: true,
						disableRefresh: true,
					});
					if (!caller) throw new APIError("UNAUTHORIZED");
					const active = (caller.session as { activeOrganizationId?: unknown })
						.activeOrganizationId;
					if (typeof active === "string" && organizations) {
						const reachable = await organizations(caller.user.id);
						if (!reachable.some((organization) => organization.id === active)) {
							throw new APIError("FORBIDDEN");
						}
					}
					return ctx.json(caller);
				},
			),
		},
	};
}
