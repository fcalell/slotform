import { session, user } from "./index.ts";
import { relateOauth } from "./relations.ts";
import { sqliteTables } from "./sqlite.ts";
import { oauth as definition } from "./tables.ts";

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
