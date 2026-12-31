import { session, user } from "./index.ts";
import { oauth as definition } from "./oauth-tables.ts";
import { relateOauth } from "./relations.ts";
import { sqliteTables } from "./sqlite.ts";

export const {
	jwks,
	oauthClient,
	oauthResource,
	oauthClientResource,
	oauthRefreshToken,
	oauthAccessToken,
	oauthConsent,
	oauthClientAssertion,
} = sqliteTables(definition, { session, user });

export const {
	oauthClientRelations,
	oauthResourceRelations,
	oauthClientResourceRelations,
	oauthRefreshTokenRelations,
	oauthAccessTokenRelations,
	oauthConsentRelations,
} = relateOauth({
	oauthClient,
	oauthResource,
	oauthClientResource,
	oauthRefreshToken,
	oauthAccessToken,
	oauthConsent,
	session,
	user,
});
