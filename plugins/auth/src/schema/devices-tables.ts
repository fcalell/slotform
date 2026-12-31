import { boolean, integer, moment, table, text } from "./fields.ts";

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
