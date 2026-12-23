import type { FolderFormat } from "../layout.ts";
import { kitApi } from "../schema.ts";

type Named<T> = Record<string, T>;

interface SnapshotTable {
	name: string;
	schema: string;
	columns: Named<{ name: string; type: string; typeSchema?: string }>;
	indexes: Named<{
		columns: { expression: string; isExpression: boolean }[];
		where?: string;
	}>;
	foreignKeys: Named<{
		tableTo: string;
		schemaTo?: string;
		columnsFrom: string[];
		columnsTo: string[];
	}>;
	compositePrimaryKeys: Named<{ columns: string[] }>;
	uniqueConstraints: Named<{ columns: string[] }>;
	policies: Named<{ using?: string; withCheck?: string }>;
	checkConstraints: Named<{ value: string }>;
	isRLSEnabled: boolean;
}

interface SnapshotView {
	name: string;
	schema: string;
	definition?: string;
	isExisting: boolean;
	materialized: boolean;
}

/** drizzle-kit's snapshot of a PostgreSQL schema (version 7), as its migration folders store it. */
export interface PostgresSnapshot {
	version: "7";
	dialect: "postgresql";
	id: string;
	prevId: string;
	tables: Named<SnapshotTable>;
	enums: Named<{ name: string; schema: string; values: string[] }>;
	schemas: Named<string>;
	sequences: Named<{ name: string }>;
	roles: Named<{ name: string }>;
	policies: Named<{ name: string }>;
	views: Named<SnapshotView>;
	_meta: {
		schemas: Named<string>;
		tables: Named<string>;
		columns: Named<string>;
	};
}

const EMPTY: PostgresSnapshot = {
	version: "7",
	dialect: "postgresql",
	id: "00000000-0000-0000-0000-000000000000",
	prevId: "",
	tables: {},
	enums: {},
	schemas: {},
	sequences: {},
	roles: {},
	policies: {},
	views: {},
	_meta: { schemas: {}, tables: {}, columns: {} },
};

export const POSTGRES: FolderFormat<PostgresSnapshot> = {
	dialect: "postgresql",
	version: "7",
	empty: EMPTY,
};

const only = <T>(
	record: Named<T>,
	keep: (value: T, name: string) => boolean,
): Named<T> =>
	Object.fromEntries(
		Object.entries(record).filter(([name, value]) => keep(value, name)),
	);

const same = (a: unknown, b: unknown): boolean =>
	JSON.stringify(a) === JSON.stringify(b);

const mapped = (
	snapshot: PostgresSnapshot,
	change: (table: SnapshotTable, key: string) => SnapshotTable,
): PostgresSnapshot => ({
	...snapshot,
	tables: Object.fromEntries(
		Object.entries(snapshot.tables).map(([key, table]) => [
			key,
			change(table, key),
		]),
	),
});

const columnsLost = (table: SnapshotTable, next: SnapshotTable): string[] =>
	Object.keys(table.columns).filter((column) => !(column in next.columns));

const reads = (sql: string | undefined, names: readonly string[]): boolean =>
	names.some((name) => sql?.includes(`"${name}"`) === true);

const viewSchema = (key: string): string => key.slice(0, key.indexOf("."));

const targetOf = (fk: { tableTo: string; schemaTo?: string }): string =>
	`${fk.schemaTo || "public"}.${fk.tableTo}`;

function retyped(
	before: SnapshotTable | undefined,
	next: SnapshotTable | undefined,
	columns: readonly string[],
): boolean {
	return columns.some((name) => {
		const from = before?.columns[name];
		const to = next?.columns[name];
		return (
			from === undefined ||
			to === undefined ||
			from.type !== to.type ||
			from.typeSchema !== to.typeSchema
		);
	});
}

function keptViews(
	prev: PostgresSnapshot,
	cur: PostgresSnapshot,
): Named<SnapshotView> {
	const reshaped = Object.entries(prev.tables).flatMap(([key, table]) => {
		const next = cur.tables[key];
		return retyped(table, next, Object.keys(table.columns)) ? [table.name] : [];
	});
	let kept = only(prev.views, (view, key) => same(view, cur.views[key]));
	for (;;) {
		const gone = Object.entries(prev.views).flatMap(([key, view]) =>
			key in kept ? [] : [view.name],
		);
		const next = only(
			kept,
			(view) =>
				view.isExisting || !reads(view.definition, [...reshaped, ...gone]),
		);
		if (same(next, kept)) return kept;
		kept = next;
	}
}

function detached(
	prev: PostgresSnapshot,
	cur: PostgresSnapshot,
): PostgresSnapshot[] {
	const unlinked = mapped(
		{
			...prev,
			views: keptViews(prev, cur),
			policies: only(prev.policies, (policy, key) =>
				same(policy, cur.policies[key]),
			),
		},
		(table, key) => {
			const next = cur.tables[key];
			const lost = next ? columnsLost(table, next) : [];
			return {
				...table,
				foreignKeys: only(
					table.foreignKeys,
					(fk, name) =>
						next !== undefined &&
						same(fk, next.foreignKeys[name]) &&
						!retyped(table, next, fk.columnsFrom) &&
						!retyped(
							prev.tables[targetOf(fk)],
							cur.tables[targetOf(fk)],
							fk.columnsTo,
						),
				),
				policies: only(
					table.policies,
					(policy, name) =>
						next !== undefined &&
						name in next.policies &&
						!reads(policy.using, lost) &&
						!reads(policy.withCheck, lost),
				),
			};
		},
	);
	const unbound = mapped(unlinked, (table, key) => {
		const next = cur.tables[key];
		if (!next) return table;
		return {
			...table,
			indexes: only(table.indexes, (index, name) =>
				same(index, next.indexes[name]),
			),
			compositePrimaryKeys: only(table.compositePrimaryKeys, (pk, name) =>
				same(pk, next.compositePrimaryKeys[name]),
			),
			uniqueConstraints: only(table.uniqueConstraints, (unique, name) =>
				same(unique, next.uniqueConstraints[name]),
			),
			checkConstraints: only(table.checkConstraints, (check, name) =>
				same(check, next.checkConstraints[name]),
			),
		};
	});
	return [unlinked, unbound];
}

function stagesOf(
	prev: PostgresSnapshot,
	cur: PostgresSnapshot,
): PostgresSnapshot[] {
	const [unlinked, unbound] = detached(prev, cur) as [
		PostgresSnapshot,
		PostgresSnapshot,
	];
	const kept = mapped(
		{ ...unbound, tables: only(unbound.tables, (_, key) => key in cur.tables) },
		(table, key) => {
			const next = cur.tables[key];
			return {
				...table,
				columns: only(
					table.columns,
					(_, name) => name in (next?.columns ?? {}),
				),
			};
		},
	);
	return [
		prev,
		unlinked,
		unbound,
		kept,
		{
			...cur,
			enums: { ...prev.enums, ...cur.enums },
			schemas: { ...prev.schemas, ...cur.schemas },
			sequences: { ...prev.sequences, ...cur.sequences },
			roles: { ...prev.roles, ...cur.roles },
		},
		cur,
	];
}

interface KitApi {
	generateMigration(
		prev: PostgresSnapshot,
		cur: PostgresSnapshot,
	): Promise<string[]>;
}

/**
 * The statements that take a database from `prev` to `cur`, in stages so drizzle-kit is only ever
 * asked what it answers correctly and never about a rename. What depends on a changed or dropped
 * column goes first (views, policies and foreign keys, then indexes and constraints), then the
 * dropped tables and columns; the new shape follows, and the types, schemas, sequences and roles
 * nothing uses any more go last. A renamed table or column is a drop and a create, which the
 * data-loss review names.
 */
export async function postgresChange(
	prev: PostgresSnapshot,
	cur: PostgresSnapshot,
): Promise<string[]> {
	const api = kitApi<KitApi>();
	const stages = stagesOf(prev, cur);
	const statements: string[] = [];
	for (let at = 1; at < stages.length; at++) {
		const from = stages[at - 1];
		const to = stages[at];
		if (from && to) statements.push(...(await api.generateMigration(from, to)));
	}
	return statements;
}

export const ident = (name: string): string => `"${name.replace(/"/g, '""')}"`;

const refOf = (table: { name: string; schema: string }): string =>
	table.schema === "" || table.schema === "public"
		? ident(table.name)
		: `${ident(table.schema)}.${ident(table.name)}`;

/** What a change removes: each dropped table and column with the SQL name the database knows it by, and every other object a line names. */
export interface PostgresDrops {
	tables: string[];
	columns: { table: string; column: string }[];
	others: string[];
}

export function postgresDrops(
	prev: PostgresSnapshot,
	cur: PostgresSnapshot,
): PostgresDrops {
	const tables: string[] = [];
	const columns: PostgresDrops["columns"] = [];
	const others: string[] = [];
	for (const [key, table] of Object.entries(prev.tables)) {
		const next = cur.tables[key];
		if (!next) {
			tables.push(refOf(table));
			continue;
		}
		for (const column of columnsLost(table, next))
			columns.push({ table: refOf(table), column });
		for (const policy of Object.keys(table.policies))
			if (!(policy in next.policies))
				others.push(`drops the policy "${policy}" of ${refOf(table)}`);
	}
	for (const [key, view] of Object.entries(prev.views))
		if (!view.isExisting && !(key in cur.views))
			others.push(
				`drops the view ${refOf({ name: view.name, schema: viewSchema(key) })}`,
			);
	for (const [key, held] of Object.entries(prev.enums)) {
		const next = cur.enums[key];
		if (!next) others.push(`drops the enum "${held.name}"`);
		else
			for (const value of held.values)
				if (!next.values.includes(value))
					others.push(`drops the value '${value}' of the enum "${held.name}"`);
	}
	for (const [kind, from, to] of [
		["schema", prev.schemas, cur.schemas],
		["sequence", prev.sequences, cur.sequences],
		["role", prev.roles, cur.roles],
	] as const)
		for (const key of Object.keys(from))
			if (!(key in to)) others.push(`drops the ${kind} "${key}"`);
	return { tables, columns, others };
}

export const postgresDropLines = (drops: PostgresDrops): string[] => [
	...drops.tables.map((table) => `drops the table ${table}`),
	...drops.columns.map(
		({ table, column }) => `drops the column "${column}" of ${table}`,
	),
	...drops.others,
];

/** Every table of a snapshot with its columns, by the SQL name the database knows it by. */
export const shapeOf = (
	snapshot: PostgresSnapshot,
): { table: string; columns: string[] }[] =>
	Object.values(snapshot.tables).map((table) => ({
		table: refOf(table),
		columns: Object.keys(table.columns),
	}));
