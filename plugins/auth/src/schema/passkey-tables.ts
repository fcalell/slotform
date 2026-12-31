import { boolean, integer, moment, table, text } from "./fields.ts";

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
