import { relations } from "@slotform/db/orm";
import type { devices as devicesTables } from "./devices-tables.ts";
import type { oauth as oauthTables } from "./oauth-tables.ts";
import type { passkey as passkeyTables } from "./passkey-tables.ts";
import type * as tables from "./tables.ts";
import type { AnyTables } from "./typed.ts";

export function relateIdentity({
	user,
	session,
	account,
}: Omit<AnyTables<typeof tables.identity>, "verification">) {
	const userRelations = relations(user, ({ many }) => ({
		sessions: many(session),
		accounts: many(account),
	}));

	const sessionRelations = relations(session, ({ one }) => ({
		user: one(user, {
			fields: [session.userId],
			references: [user.id],
		}),
	}));

	const accountRelations = relations(account, ({ one }) => ({
		user: one(user, {
			fields: [account.userId],
			references: [user.id],
		}),
	}));

	return { userRelations, sessionRelations, accountRelations };
}

export function relateOrganization({
	organization,
	member,
	invitation,
	user,
}: AnyTables<typeof tables.organization> &
	Pick<AnyTables<typeof tables.identity>, "user">) {
	const organizationRelations = relations(organization, ({ many }) => ({
		members: many(member),
		invitations: many(invitation),
	}));

	const memberRelations = relations(member, ({ one }) => ({
		organization: one(organization, {
			fields: [member.organizationId],
			references: [organization.id],
		}),
		user: one(user, {
			fields: [member.userId],
			references: [user.id],
		}),
	}));

	const invitationRelations = relations(invitation, ({ one }) => ({
		organization: one(organization, {
			fields: [invitation.organizationId],
			references: [organization.id],
		}),
		inviter: one(user, {
			fields: [invitation.inviterId],
			references: [user.id],
		}),
	}));

	return { organizationRelations, memberRelations, invitationRelations };
}

export function relatePasskey({
	passkey,
	user,
}: AnyTables<typeof passkeyTables> &
	Pick<AnyTables<typeof tables.identity>, "user">) {
	const passkeyRelations = relations(passkey, ({ one }) => ({
		user: one(user, {
			fields: [passkey.userId],
			references: [user.id],
		}),
	}));

	return { passkeyRelations };
}

export function relateDevices({
	apikey,
	user,
}: AnyTables<typeof devicesTables> &
	Pick<AnyTables<typeof tables.identity>, "user">) {
	const apikeyRelations = relations(apikey, ({ one }) => ({
		user: one(user, {
			fields: [apikey.referenceId],
			references: [user.id],
		}),
	}));

	return { apikeyRelations };
}

export function relateOauth({
	oauthClient,
	oauthResource,
	oauthClientResource,
	oauthRefreshToken,
	oauthAccessToken,
	oauthConsent,
	session,
	user,
}: Omit<AnyTables<typeof oauthTables>, "jwks" | "oauthClientAssertion"> &
	Pick<AnyTables<typeof tables.identity>, "session" | "user">) {
	const oauthClientRelations = relations(oauthClient, ({ one, many }) => ({
		user: one(user, {
			fields: [oauthClient.userId],
			references: [user.id],
		}),
		oauthClientResources: many(oauthClientResource),
		oauthRefreshTokens: many(oauthRefreshToken),
		oauthAccessTokens: many(oauthAccessToken),
		oauthConsents: many(oauthConsent),
	}));

	const oauthResourceRelations = relations(oauthResource, ({ many }) => ({
		oauthClientResources: many(oauthClientResource),
	}));

	const oauthClientResourceRelations = relations(
		oauthClientResource,
		({ one }) => ({
			oauthClient: one(oauthClient, {
				fields: [oauthClientResource.clientId],
				references: [oauthClient.clientId],
			}),
			oauthResource: one(oauthResource, {
				fields: [oauthClientResource.resourceId],
				references: [oauthResource.identifier],
			}),
		}),
	);

	const oauthRefreshTokenRelations = relations(
		oauthRefreshToken,
		({ one, many }) => ({
			oauthClient: one(oauthClient, {
				fields: [oauthRefreshToken.clientId],
				references: [oauthClient.clientId],
			}),
			session: one(session, {
				fields: [oauthRefreshToken.sessionId],
				references: [session.id],
			}),
			user: one(user, {
				fields: [oauthRefreshToken.userId],
				references: [user.id],
			}),
			oauthAccessTokens: many(oauthAccessToken),
		}),
	);

	const oauthAccessTokenRelations = relations(oauthAccessToken, ({ one }) => ({
		oauthClient: one(oauthClient, {
			fields: [oauthAccessToken.clientId],
			references: [oauthClient.clientId],
		}),
		session: one(session, {
			fields: [oauthAccessToken.sessionId],
			references: [session.id],
		}),
		user: one(user, {
			fields: [oauthAccessToken.userId],
			references: [user.id],
		}),
		oauthRefreshToken: one(oauthRefreshToken, {
			fields: [oauthAccessToken.refreshId],
			references: [oauthRefreshToken.id],
		}),
	}));

	const oauthConsentRelations = relations(oauthConsent, ({ one }) => ({
		oauthClient: one(oauthClient, {
			fields: [oauthConsent.clientId],
			references: [oauthClient.clientId],
		}),
		user: one(user, {
			fields: [oauthConsent.userId],
			references: [user.id],
		}),
	}));

	return {
		oauthClientRelations,
		oauthResourceRelations,
		oauthClientResourceRelations,
		oauthRefreshTokenRelations,
		oauthAccessTokenRelations,
		oauthConsentRelations,
	};
}
