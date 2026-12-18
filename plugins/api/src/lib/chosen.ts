import { and, type SQL, sql } from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";
import type { Selector } from "../schema.ts";

export interface ChosenOptions<Q> {
	/** The table's id column. */
	id: SQLiteColumn;
	/** The where clause of the read's query, the one its list procedure builds from the same input. */
	where: (query: Q) => SQL | undefined;
	/** The rows the caller may act on now, whatever the selection names: the scope and access condition the list procedure adds to its query (`eq(tasks.ownerId, context.session.user.id)`). */
	permitted: SQL;
}

function idList(ids: readonly string[]): SQL {
	return sql`(select value from json_each(${JSON.stringify(ids)}))`;
}

/** The rows a selector names, as a where clause, within the rows the caller may act on: `{ ids }` those of the rows named the caller still reaches, `{ query, except }` every permitted row the query matches but the excepted. An id the caller no longer reaches is skipped, never acted on. Each list binds one value, whatever its length. */
export function chosenWhere<Q>(
	selection: Selector<Q>,
	options: ChosenOptions<Q>,
): SQL {
	const { id, permitted } = options;
	if ("ids" in selection) {
		return and(permitted, sql`${id} in ${idList(selection.ids)}`) ?? permitted;
	}
	const kept =
		selection.except.length > 0
			? sql`${id} not in ${idList(selection.except)}`
			: undefined;
	return and(permitted, options.where(selection.query), kept) ?? permitted;
}
