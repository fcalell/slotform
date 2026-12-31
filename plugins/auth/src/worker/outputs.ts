import { z } from "@slotform/api/schema";

const USER_SUMMARY = z.object({
	id: z.string(),
	email: z.string(),
	name: z.string(),
	image: z.string().nullish(),
});

const USER = USER_SUMMARY.extend({
	emailVerified: z.boolean(),
	createdAt: z.date(),
	updatedAt: z.date(),
});

export const SIGNED_IN = z.object({ user: USER });

export const OAUTH_REDIRECT = z.object({
	redirect: z.boolean(),
	url: z.string(),
});

export type OAuthRedirect = z.infer<typeof OAUTH_REDIRECT>;

export const SESSION_VIEW = z
	.looseObject({
		user: USER,
		session: z.object({
			id: z.string(),
			userId: z.string(),
			expiresAt: z.date(),
			createdAt: z.date(),
			updatedAt: z.date(),
			activeOrganizationId: z.string().nullish(),
		}),
	})
	.nullable();

export type SessionView = z.infer<typeof SESSION_VIEW>;

export const MEMBER_ORGANIZATION = z.object({
	id: z.string(),
	name: z.string(),
	slug: z.string(),
	logo: z.string().nullable(),
	role: z.string(),
});

export type MemberOrganization = z.infer<typeof MEMBER_ORGANIZATION>;

export const ORGANIZATION = z.object({
	id: z.string(),
	name: z.string(),
	slug: z.string(),
	logo: z.string().nullish(),
	createdAt: z.date(),
});

export const INVITATION = z.object({
	id: z.string(),
	organizationId: z.string(),
	email: z.string(),
	role: z.string(),
	status: z.enum(["pending", "accepted", "rejected", "canceled"]),
	inviterId: z.string(),
	expiresAt: z.date(),
	createdAt: z.date(),
});

export type Invitation = z.infer<typeof INVITATION>;

export type InvitationStatus = Invitation["status"];

export const ORGANIZATION_MEMBER = z.object({
	id: z.string(),
	organizationId: z.string(),
	userId: z.string(),
	role: z.string(),
	createdAt: z.date(),
});

export type OrganizationMember = z.infer<typeof ORGANIZATION_MEMBER>;

export const ACTIVE_MEMBER = ORGANIZATION_MEMBER.extend({ user: USER_SUMMARY });

export type ActiveMember = z.infer<typeof ACTIVE_MEMBER>;

export const ACCEPTED_INVITATION = z.object({
	invitation: INVITATION,
	member: ORGANIZATION_MEMBER,
});

export type AcceptedInvitation = z.infer<typeof ACCEPTED_INVITATION>;

export interface RejectedInvitation {
	invitation: Invitation | null;
	member: null;
}

export interface ActiveOrganization {
	id: string;
	name: string;
	slug: string;
	createdAt: Date;
	logo?: string | null;
	metadata?: unknown;
	members: (OrganizationMember & {
		user: { id: string; email: string; name: string; image?: string };
	})[];
	invitations: Invitation[];
}
