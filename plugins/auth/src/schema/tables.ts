import {
	boolean,
	integer,
	json,
	moment,
	strings,
	table,
	text,
} from "./fields.ts";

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

export const passkey = {
	passkey: table(
		"passkey",
		{
			id: text("id").key(),
			name: text("name"),
			publicKey: text("public_key").required(),
			userId: text("user_id").required().references("user", "id", "cascade"),
			credentialID: text("credential_id").required(),
			counter: integer("counter").required(),
			deviceType: text("device_type").required(),
			backedUp: boolean("backed_up").required(),
			transports: text("transports"),
			createdAt: moment("created_at"),
			aaguid: text("aaguid"),
		},
		[
			{ name: "passkey_userId_idx", fields: ["userId"] },
			{ name: "passkey_credentialID_idx", fields: ["credentialID"] },
		],
	),
};

export const devices = {
	apikey: table(
		"apikey",
		{
			id: text("id").key(),
			configId: text("config_id").initially("default").required(),
			name: text("name"),
			start: text("start"),
			referenceId: text("reference_id")
				.required()
				.references("user", "id", "cascade"),
			prefix: text("prefix"),
			key: text("key").required(),
			refillInterval: integer("refill_interval"),
			refillAmount: integer("refill_amount"),
			lastRefillAt: moment("last_refill_at"),
			enabled: boolean("enabled").initially(true),
			rateLimitEnabled: boolean("rate_limit_enabled").initially(true),
			rateLimitTimeWindow: integer("rate_limit_time_window"),
			rateLimitMax: integer("rate_limit_max"),
			requestCount: integer("request_count").initially(0),
			remaining: integer("remaining"),
			lastRequest: moment("last_request"),
			expiresAt: moment("expires_at"),
			createdAt: moment("created_at").required(),
			updatedAt: moment("updated_at").required(),
			permissions: text("permissions"),
			metadata: text("metadata"),
		},
		[
			{ name: "apikey_configId_idx", fields: ["configId"] },
			{ name: "apikey_referenceId_idx", fields: ["referenceId"] },
			{ name: "apikey_key_idx", fields: ["key"] },
		],
	),
};

export const oauth = {
	jwks: table("jwks", {
		id: text("id").key(),
		publicKey: text("public_key").required(),
		privateKey: text("private_key").required(),
		createdAt: moment("created_at").required(),
		expiresAt: moment("expires_at"),
		alg: text("alg"),
		crv: text("crv"),
	}),
	oauthClient: table(
		"oauth_client",
		{
			id: text("id").key(),
			clientId: text("client_id").required().unique(),
			clientSecret: text("client_secret"),
			clientDiscoveryId: text("client_discovery_id"),
			disabled: boolean("disabled").initially(false),
			skipConsent: boolean("skip_consent"),
			enableEndSession: boolean("enable_end_session"),
			subjectType: text("subject_type"),
			scopes: strings("scopes"),
			clientCredentialsScopes: strings("client_credentials_scopes").emptyList(),
			userId: text("user_id").references("user", "id", "set null"),
			createdAt: moment("created_at"),
			updatedAt: moment("updated_at"),
			name: text("name"),
			uri: text("uri"),
			icon: text("icon"),
			contacts: strings("contacts"),
			tos: text("tos"),
			policy: text("policy"),
			softwareId: text("software_id"),
			softwareVersion: text("software_version"),
			softwareStatement: text("software_statement"),
			redirectUris: strings("redirect_uris").required(),
			postLogoutRedirectUris: strings("post_logout_redirect_uris"),
			backchannelLogoutUri: text("backchannel_logout_uri"),
			backchannelLogoutSessionRequired: boolean(
				"backchannel_logout_session_required",
			),
			tokenEndpointAuthMethod: text("token_endpoint_auth_method"),
			applicationType: text("application_type"),
			jwks: text("jwks"),
			jwksUri: text("jwks_uri"),
			grantTypes: strings("grant_types"),
			responseTypes: strings("response_types"),
			requirePKCE: boolean("require_pkce"),
			dpopBoundAccessTokens: boolean("dpop_bound_access_tokens").initially(
				false,
			),
			referenceId: text("reference_id"),
			metadata: json("metadata"),
		},
		[{ name: "oauthClient_userId_idx", fields: ["userId"] }],
	),
	oauthResource: table("oauth_resource", {
		id: text("id").key(),
		identifier: text("identifier").required().unique(),
		name: text("name").required(),
		accessTokenTtl: integer("access_token_ttl"),
		refreshTokenTtl: integer("refresh_token_ttl"),
		signingAlgorithm: text("signing_algorithm"),
		signingKeyId: text("signing_key_id"),
		allowedScopes: strings("allowed_scopes"),
		customClaims: json("custom_claims"),
		dpopBoundAccessTokensRequired: boolean(
			"dpop_bound_access_tokens_required",
		).initially(false),
		disabled: boolean("disabled").initially(false),
		createdAt: moment("created_at"),
		updatedAt: moment("updated_at"),
		policyVersion: integer("policy_version").initially(1),
		metadata: json("metadata"),
	}),
	oauthClientResource: table(
		"oauth_client_resource",
		{
			id: text("id").key(),
			clientId: text("client_id")
				.required()
				.references("oauthClient", "clientId", "cascade"),
			resourceId: text("resource_id")
				.required()
				.references("oauthResource", "identifier", "cascade"),
			metadata: json("metadata"),
			createdAt: moment("created_at"),
		},
		[
			{
				name: "oauthClientResource_clientId_resourceId_uidx",
				fields: ["clientId", "resourceId"],
				unique: true,
			},
			{ name: "oauthClientResource_clientId_idx", fields: ["clientId"] },
			{ name: "oauthClientResource_resourceId_idx", fields: ["resourceId"] },
		],
	),
	oauthRefreshToken: table(
		"oauth_refresh_token",
		{
			id: text("id").key(),
			token: text("token").required().unique(),
			clientId: text("client_id")
				.required()
				.references("oauthClient", "clientId"),
			sessionId: text("session_id").references("session", "id", "set null"),
			userId: text("user_id").required().references("user", "id", "cascade"),
			referenceId: text("reference_id"),
			authorizationCodeId: text("authorization_code_id"),
			resources: strings("resources"),
			requestedUserInfoClaims: strings("requested_user_info_claims"),
			expiresAt: moment("expires_at"),
			createdAt: moment("created_at"),
			revoked: moment("revoked"),
			rotatedAt: moment("rotated_at"),
			rotationReplayResponse: text("rotation_replay_response"),
			rotationReplayExpiresAt: moment("rotation_replay_expires_at"),
			authTime: moment("auth_time"),
			confirmation: json("confirmation"),
			scopes: strings("scopes").required(),
		},
		[
			{ name: "oauthRefreshToken_clientId_idx", fields: ["clientId"] },
			{ name: "oauthRefreshToken_sessionId_idx", fields: ["sessionId"] },
			{ name: "oauthRefreshToken_userId_idx", fields: ["userId"] },
			{
				name: "oauthRefreshToken_authorizationCodeId_idx",
				fields: ["authorizationCodeId"],
			},
		],
	),
	oauthAccessToken: table(
		"oauth_access_token",
		{
			id: text("id").key(),
			token: text("token").unique(),
			clientId: text("client_id")
				.required()
				.references("oauthClient", "clientId"),
			sessionId: text("session_id").references("session", "id", "set null"),
			userId: text("user_id").references("user", "id", "cascade"),
			referenceId: text("reference_id"),
			authorizationCodeId: text("authorization_code_id"),
			resources: strings("resources"),
			requestedUserInfoClaims: strings("requested_user_info_claims"),
			refreshId: text("refresh_id").references("oauthRefreshToken", "id"),
			expiresAt: moment("expires_at"),
			createdAt: moment("created_at"),
			revoked: moment("revoked"),
			confirmation: json("confirmation"),
			scopes: strings("scopes").required(),
		},
		[
			{ name: "oauthAccessToken_clientId_idx", fields: ["clientId"] },
			{ name: "oauthAccessToken_sessionId_idx", fields: ["sessionId"] },
			{ name: "oauthAccessToken_userId_idx", fields: ["userId"] },
			{
				name: "oauthAccessToken_authorizationCodeId_idx",
				fields: ["authorizationCodeId"],
			},
			{ name: "oauthAccessToken_refreshId_idx", fields: ["refreshId"] },
		],
	),
	oauthConsent: table(
		"oauth_consent",
		{
			id: text("id").key(),
			clientId: text("client_id")
				.required()
				.references("oauthClient", "clientId"),
			userId: text("user_id").references("user", "id", "cascade"),
			referenceId: text("reference_id"),
			resources: strings("resources"),
			requestedUserInfoClaims: strings("requested_user_info_claims"),
			scopes: strings("scopes").required(),
			revision: text("revision").generated(() => crypto.randomUUID()),
			createdAt: moment("created_at"),
			updatedAt: moment("updated_at"),
		},
		[
			{
				name: "oauthConsent_revision_uidx",
				fields: ["revision"],
				unique: true,
			},
			{ name: "oauthConsent_clientId_idx", fields: ["clientId"] },
			{ name: "oauthConsent_userId_idx", fields: ["userId"] },
			{
				name: "oauthConsent_clientId_userId_referenceId_uidx",
				fields: ["clientId", "userId", "referenceId"],
				unique: true,
			},
		],
	),
	oauthClientAssertion: table("oauth_client_assertion", {
		id: text("id").key(),
		expiresAt: moment("expires_at").required(),
	}),
};
