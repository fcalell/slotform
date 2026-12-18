import type { SqliteSnapshot } from "./schema.ts";

/** The columns of each table of a schema snapshot. */
export function snapshotColumns(
	snapshot: SqliteSnapshot,
): Map<string, ReadonlySet<string>> {
	return new Map(
		Object.entries(snapshot.tables).map(([table, def]) => [
			table,
			new Set(Object.values(def.columns).map((column) => column.name)),
		]),
	);
}

const unquote = (name: string): string =>
	name.trim().replace(/^[`"]|[`"]$/g, "");

const COPY =
	/INSERT INTO `__new_(\w+)`\(([^)]*)\) SELECT ([^;]*?) FROM `(\w+)`;/g;

/** The migration with each table copy's column lists cut to the columns the table had before it. */
export function copyOnlyExisting(
	sql: string,
	before: Map<string, ReadonlySet<string>>,
): string {
	return sql.replace(
		COPY,
		(
			whole: string,
			table: string,
			into: string,
			from: string,
			source: string,
		) => {
			const had = before.get(source);
			if (!had || table !== source) return whole;
			const targets = into.split(",").map(unquote);
			const reads = from.split(",").map(unquote);
			if (targets.length !== reads.length) return whole;
			const keep = reads.flatMap((read, at) => (had.has(read) ? [at] : []));
			if (keep.length === reads.length || keep.length === 0) return whole;
			const quoted = (names: string[]) =>
				keep.map((at) => `"${names[at]}"`).join(", ");
			return `INSERT INTO \`__new_${table}\`(${quoted(targets)}) SELECT ${quoted(reads)} FROM \`${source}\`;`;
		},
	);
}

const INDEX =
	/(CREATE (?:UNIQUE )?INDEX `\w+` ON `(\w+)` \()(.*)(\)(?: WHERE [^\n]*)?;)/g;

/** The migration with an index expression written as the SQL it is. drizzle-kit writes an expression index (``index().on(sql`${t.title} collate nocase`)``) as it is when it creates the table, but when it rebuilds the table it quotes the whole expression as a column name (`` `"title" collate nocase` ``), which SQLite reads as a missing column. */
export function expressionIndexes(
	sql: string,
	columns: Map<string, ReadonlySet<string>>,
): string {
	return sql.replace(
		INDEX,
		(
			whole: string,
			head: string,
			table: string,
			list: string,
			tail: string,
		) => {
			const has = columns.get(table);
			if (!has) return whole;
			const fixed = list.replace(/`([^`]*)`/g, (item, inner: string) =>
				has.has(inner) ? item : inner,
			);
			return `${head}${fixed}${tail}`;
		},
	);
}
