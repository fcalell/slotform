import { boolean, moment, table, text } from "./fields.ts";

export const identity = {
	user: table("user", {
		id: text("id").key(),
		name: text("name").required(),
		email: text("email").required().unique(),
		emailVerified: boolean("email_verified").initially(false).required(),
		image: text("image"),
		createdAt: moment("created_at").now().required(),
		updatedAt: moment("updated_at").now().touched().required(),
	}),
	session: table(
		"session",
		{
			id: text("id").key(),
			expiresAt: moment("expires_at").required(),
			token: text("token").required().unique(),
			createdAt: moment("created_at").now().required(),
			updatedAt: moment("updated_at").touched().required(),
			ipAddress: text("ip_address"),
			userAgent: text("user_agent"),
			userId: text("user_id").required().references("user", "id", "cascade"),
			activeOrganizationId: text("active_organization_id"),
		},
		[{ name: "session_userId_idx", fields: ["userId"] }],
	),
	account: table(
		"account",
		{
			id: text("id").key(),
			accountId: text("account_id").required(),
			providerId: text("provider_id").required(),
			userId: text("user_id").required().references("user", "id", "cascade"),
			accessToken: text("access_token"),
			refreshToken: text("refresh_token"),
			idToken: text("id_token"),
			accessTokenExpiresAt: moment("access_token_expires_at"),
			refreshTokenExpiresAt: moment("refresh_token_expires_at"),
			scope: text("scope"),
			password: text("password"),
			createdAt: moment("created_at").now().required(),
			updatedAt: moment("updated_at").touched().required(),
		},
		[{ name: "account_userId_idx", fields: ["userId"] }],
	),
	verification: table(
		"verification",
		{
			id: text("id").key(),
			identifier: text("identifier").required(),
			value: text("value").required(),
			expiresAt: moment("expires_at").required(),
			createdAt: moment("created_at").now().required(),
			updatedAt: moment("updated_at").now().touched().required(),
		},
		[{ name: "verification_identifier_idx", fields: ["identifier"] }],
	),
};

export const organization = {
	organization: table("organization", {
		id: text("id").key(),
		name: text("name").required(),
		slug: text("slug").required().unique(),
		logo: text("logo"),
		createdAt: moment("created_at").now().required(),
		metadata: text("metadata"),
	}),
	member: table(
		"member",
		{
			id: text("id").key(),
			organizationId: text("organization_id")
				.required()
				.references("organization", "id"),
			userId: text("user_id").required().references("user", "id", "cascade"),
			role: text("role").required().initially("member"),
			createdAt: moment("created_at").now().required(),
		},
		[
			{ name: "member_organizationId_idx", fields: ["organizationId"] },
			{ name: "member_userId_idx", fields: ["userId"] },
		],
	),
	invitation: table(
		"invitation",
		{
			id: text("id").key(),
			organizationId: text("organization_id")
				.required()
				.references("organization", "id"),
			email: text("email").required(),
			role: text("role"),
			status: text("status").required().initially("pending"),
			expiresAt: moment("expires_at").required(),
			createdAt: moment("created_at").now().required(),
			inviterId: text("inviter_id")
				.required()
				.references("user", "id", "cascade"),
		},
		[
			{ name: "invitation_organizationId_idx", fields: ["organizationId"] },
			{ name: "invitation_email_idx", fields: ["email"] },
		],
	),
};
