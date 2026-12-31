import { oauth as definition } from "../oauth-tables.ts";
import { postgresTables } from "../postgres.ts";
import { relateOauth } from "../relations.ts";
import { session, user } from "./index.ts";

export const {
	jwks,
	oauthClient,
	oauthResource,
	oauthClientResource,
	oauthRefreshToken,
	oauthAccessToken,
	oauthConsent,
	oauthClientAssertion,
} = postgresTables(definition, { session, user });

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
