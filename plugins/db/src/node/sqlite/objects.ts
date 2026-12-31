export const D1_MIGRATIONS_TABLE = "d1_migrations";

export interface StoredObject {
	type: string;
	name: string;
	sql: string | null;
}

export const OBJECTS =
	"SELECT type, name, sql FROM sqlite_master WHERE type IN ('table', 'view', 'trigger') AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'";

export function describe(objects: StoredObject[]): string {
	const tables = objects.filter((o) => o.type === "table").length;
	return `${tables} table(s), ${objects.length - tables} view(s) and trigger(s)`;
}
