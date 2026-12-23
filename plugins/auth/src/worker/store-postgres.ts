import { and, not, sql } from "@slotform/db/orm/postgres";
import { apikey } from "../schema/postgres/devices.ts";
import * as identity from "../schema/postgres/index.ts";
import * as oauth from "../schema/postgres/oauth.ts";
import * as organization from "../schema/postgres/organization.ts";
import { passkey } from "../schema/postgres/passkey.ts";
import { type AuthStore, firstOf, type Store } from "./store.ts";

interface Transacting extends Store {
	transaction<T>(run: (tx: Store) => Promise<T>): Promise<T>;
}

/** PostgreSQL runs statements at once, so a guarded write is a transaction that locks the row the rule is about, reads the rule after every write before it, and only then writes. */
export const postgresStore: AuthStore = {
	provider: "pg",
	tables: { ...identity, ...organization, ...oauth, passkey, apikey },
	guard: (db, { table, target, allowed, held, refused }, run) =>
		(db as Transacting).transaction(async (tx) => {
			await tx
				.select({ held: sql`1` })
				.from(held.table)
				.where(held.where)
				.for("update");
			const blocked = await firstOf(
				tx
					.select({ found: sql`1` })
					.from(target === null ? held.table : table)
					.where(and(target ?? held.where, not(allowed)))
					.limit(1),
			);
			if (blocked) throw refused();
			return run(tx);
		}),
};
