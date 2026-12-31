import type { SlotRef } from "@slotform/cli";
import { slotsOf } from "@slotform/cli";
import { SlotformError } from "@slotform/cli/errors";
import type { cloudflare } from "@slotform/cloudflare";
import type { D1Settings, DbSettings, ResolvedDbOptions } from "../types.ts";
import { d1Runtime } from "./d1/runtime.ts";
import { fileRuntime } from "./file/runtime.ts";
import { postgresRuntime } from "./postgres/runtime.ts";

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

export function onD1(settings: DbSettings, what: string): D1Settings {
	if (settings.dialect === "d1") return settings;
	throw new SlotformError(
		`${what} applies only to a database on Cloudflare D1.`,
		"DB_D1_ONLY",
	);
}

export function runtimeOf(settings: DbSettings) {
	switch (settings.dialect) {
		case "d1":
			return d1Runtime(settings);
		case "postgres":
			return postgresRuntime(settings);
		case "sqlite":
			return fileRuntime(settings);
	}
}

export function onNode(settings: DbSettings) {
	const runtime = runtimeOf(settings);
	if ("service" in runtime) return runtime;
	throw new SlotformError(
		"A D1 database runs on cloudflare(), not node().",
		"DB_TARGET",
	);
}
