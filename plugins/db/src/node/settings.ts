import type { SlotRef } from "@slotform/cli";
import { slotsOf } from "@slotform/cli";
import type { cloudflare } from "@slotform/cloudflare";
import type { DbSettings, ResolvedDbOptions } from "../types.ts";

const cloudflareSlots = slotsOf<typeof cloudflare>("cloudflare");

export async function dbSettings(
	options: ResolvedDbOptions,
	ctx: {
		has(plugin: string): boolean;
		resolve<T>(slot: SlotRef<T>): Promise<T>;
	},
): Promise<DbSettings> {
	if (!ctx.has("cloudflare")) return { ...options, dialect: "sqlite" };
	return {
		...options,
		dialect: "d1",
		persist: await ctx.resolve(cloudflareSlots.localState),
	};
}
