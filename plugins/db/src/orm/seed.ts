import type { InferInsertModel, Table } from "drizzle-orm";

export interface SeedEntry {
	table: Table;
	rows: Array<Record<string, unknown>>;
}

export function seedTable<T extends Table>(
	table: T,
	rows: Array<InferInsertModel<T>>,
): SeedEntry {
	return { table, rows: rows as Array<Record<string, unknown>> };
}

export function defineSeed(entries: SeedEntry[]): SeedEntry[] {
	return entries;
}
