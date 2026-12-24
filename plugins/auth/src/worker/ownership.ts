import { APIError } from "better-auth/api";

const OWNER = "owner";

export interface OwnershipAdapter {
	findMany<T>(args: {
		model: string;
		where: { field: string; value: unknown }[];
	}): Promise<T[]>;
}

interface MemberRow {
	id: string;
	userId: string;
	organizationId: string;
	role: string;
}

const owns = (member: MemberRow): boolean =>
	member.role.split(",").includes(OWNER);

export const soleOwner = (): APIError =>
	new APIError("BAD_REQUEST", {
		code: "SOLE_OWNER",
		message:
			"You are the only owner of an organization. Make another member an owner, or delete the organization, before deleting your account.",
	});

export async function refuseStrandedOwnership(
	adapter: OwnershipAdapter,
	userId: string,
): Promise<void> {
	const memberships = await adapter.findMany<MemberRow>({
		model: "member",
		where: [{ field: "userId", value: userId }],
	});
	for (const membership of memberships.filter(owns)) {
		const members = await adapter.findMany<MemberRow>({
			model: "member",
			where: [{ field: "organizationId", value: membership.organizationId }],
		});
		if (!members.some((member) => member.userId !== userId && owns(member))) {
			throw soleOwner();
		}
	}
}
