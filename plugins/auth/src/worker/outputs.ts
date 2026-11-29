export interface OAuthClientPublic {
	client_id: string;
	client_name?: string;
	client_uri?: string;
	logo_uri?: string;
	contacts?: string[];
	tos_uri?: string;
	policy_uri?: string;
}

export type InvitationStatus = "pending" | "accepted" | "rejected" | "canceled";

export interface Invitation {
	id: string;
	organizationId: string;
	email: string;
	role: string;
	status: InvitationStatus;
	inviterId: string;
	expiresAt: Date;
	createdAt: Date;
}

export interface OrganizationMember {
	id: string;
	organizationId: string;
	userId: string;
	role: string;
	createdAt: Date;
}

export interface AcceptedInvitation {
	invitation: Invitation;
	member: OrganizationMember;
}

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

export const DEVICE_KEY_PREFIX = "stk_";

export const DEVICE_KEY_LENGTH = 48;

export interface Device {
	id: string;
	name: string;
	start: string;
	createdAt: Date;
	expiresAt: Date | null;
	lastUsedAt: Date | null;
}

export interface CreatedDevice {
	device: Device;
	key: string;
}

export interface OAuthGrant {
	id: string;
	name: string;
	uri: string | null;
	organizationId: string;
	scopes: string[];
	createdAt: Date;
}
