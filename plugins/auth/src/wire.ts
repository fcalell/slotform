export const AUTH_PREFIX = "/api/auth";

export const OAUTH_DISCOVERY_PREFIXES = [
	"/.well-known/oauth-authorization-server",
	"/.well-known/oauth-protected-resource",
] as const;

export const CLIENT_IP_HEADER = "cf-connecting-ip";

export const DEVICE_KEY_LENGTH = 48;
