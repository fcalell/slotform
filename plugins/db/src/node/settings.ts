import type { SlotRef } from "@slotform/cli";
import { slotsOf } from "@slotform/cli";
import { SlotformError } from "@slotform/cli/errors";
import type { cloudflare } from "@slotform/cloudflare";
import type { DbSettings, ResolvedDbOptions } from "../types.ts";

const cloudflareSlots = slotsOf<typeof cloudflare>("cloudflare");

const refused = (message: string): SlotformError =>
	new SlotformError(message, "DB_TARGET");

export async function dbSettings(
	options: ResolvedDbOptions,
	ctx: {
		has(plugin: string): boolean;
		resolve<T>(slot: SlotRef<T>): Promise<T>;
	},
): Promise<DbSettings> {
	if (options.dialect === undefined) {
		if (!ctx.has("cloudflare"))
			throw refused(
				'db() names no database, and a node() app chooses one: db({ dialect: "postgres" }) reads its URL from DATABASE_URL, db({ dialect: "sqlite" }) keeps a file. A db() with no dialect is the D1 database of a cloudflare() app.',
			);
		return {
			...options,
			dialect: "d1",
			persist: await ctx.resolve(cloudflareSlots.localState),
		};
	}
	if (ctx.has("cloudflare"))
		throw refused(
			`db({ dialect: "${options.dialect}" }) runs on node(), and this app runs on cloudflare(), whose database is D1: remove \`dialect\`, or replace cloudflare() with node().`,
		);
	if (!ctx.has("node"))
		throw refused(
			`db({ dialect: "${options.dialect}" }) needs the node plugin: \`slotform add node\`.`,
		);
	return options;
}
