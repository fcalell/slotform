import type { ClientBase } from "pg";
import {
	compareHistory,
	HISTORY_TABLE,
	type HistoryRow,
	type Migration,
	type MigrationState,
} from "../migrations/history.ts";

export const HISTORY_SCHEMA = "drizzle";

export const HISTORY = `"${HISTORY_SCHEMA}"."${HISTORY_TABLE}"`;

const PUSHED_TABLE = "__slotform_pushed";

export const PUSHED = `"${HISTORY_SCHEMA}"."${PUSHED_TABLE}"`;

const PRESENT = `select c.relname as name, has_schema_privilege(n.oid, 'usage') and has_table_privilege(c.oid, 'select') as readable
from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
where n.nspname = $1 and c.relname = any($2)`;

export class HistoryUnreadable extends Error {}

const PUSHED_HERE =
	"its schema was pushed from src/schema (`slotform db push` or `slotform dev`), so it follows no migration: apply to another database, or empty this one with `slotform db reset`";

export async function readState(
	client: ClientBase,
	migrations: Migration[],
): Promise<MigrationState> {
	const { rows: present } = await client.query<{
		name: string;
		readable: boolean;
	}>(PRESENT, [HISTORY_SCHEMA, [HISTORY_TABLE, PUSHED_TABLE]]);
	const history = present.find((table) => table.name === HISTORY_TABLE);
	if (history?.readable === false)
		throw new HistoryUnreadable(
			`its role cannot read ${HISTORY}: grant it usage on the schema "${HISTORY_SCHEMA}" and select on the table`,
		);
	const applied: HistoryRow[] = history
		? (
				await client.query<HistoryRow>(
					`select hash, created_at from ${HISTORY} order by created_at, id`,
				)
			).rows
		: [];
	const state = compareHistory(migrations, applied);
	return present.some((table) => table.name === PUSHED_TABLE) &&
		state.divergence === null
		? { ...state, divergence: PUSHED_HERE }
		: state;
}

/** The schema `slotform db push` last gave this database; null when it was never pushed to. */
export async function readPushed<T>(client: ClientBase): Promise<T | null> {
	const { rows: present } = await client.query(PRESENT, [
		HISTORY_SCHEMA,
		[PUSHED_TABLE],
	]);
	if (present.length === 0) return null;
	const { rows } = await client.query<{ snapshot: T }>(
		`select snapshot from ${PUSHED}`,
	);
	return rows[0]?.snapshot ?? null;
}
