import { randomBytes, randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import type { Client } from "pg";
import {
	migrationSetProblems,
	readMigrations,
} from "../../migrations/history.ts";
import {
	HISTORY_SCHEMA,
	PUSHED,
	readPushed,
	readState,
} from "../../postgres/history.ts";
import {
	applyPostgresMigrations,
	inspectPostgresMigrations,
} from "../../postgres/migrate.ts";
import {
	changing,
	isLockWait,
	withConnection,
} from "../../postgres/session.ts";
import { databaseUrl, onDatabase, targetOf } from "../../postgres/url.ts";
import type { PostgresSettings } from "../../types.ts";
import {
	appendMigrations,
	migrationFiles,
	migrationSql,
	migrationsDir,
	missingSnapshots,
	type NewMigration,
	newestSnapshot,
	readJournal,
	readSnapshot,
} from "../layout.ts";
import { migrationLockPath, withMigrationLock } from "../lock.ts";
import { readSchemaSnapshot } from "../schema.ts";
import { ident } from "../seed.ts";
import {
	type DatabaseTooling,
	type MigrationCheck,
	NOTHING_COMMITTED,
	type ReviewDrops,
} from "../tooling.ts";
import { executeSeed, planSeed } from "./seed.ts";
import {
	POSTGRES,
	type PostgresDrops,
	type PostgresSnapshot,
	postgresChange,
	postgresDropLines,
	postgresDrops,
	shapeOf,
} from "./snapshot.ts";

const CUSTOM_SQL = "-- Custom migration: write its SQL below.\n";

const plural = (n: number, one: string): string =>
	`${n} ${one}${n === 1 ? "" : "s"}`;

const messageOf = (error: unknown): string =>
	error instanceof Error ? error.message : String(error);

async function heldSnapshot(
	client: Client,
	dir: string,
): Promise<PostgresSnapshot> {
	const pushed = await readPushed<PostgresSnapshot>(client);
	if (pushed !== null) return pushed;
	const migrations = existsSync(dir) ? readMigrations(dir, "postgresql") : [];
	const { applied, divergence } = await readState(client, migrations);
	if (divergence !== null)
		throw new Error(
			`${divergence}. Nothing was changed: \`slotform db reset\` empties it.`,
		);
	const last = (readJournal(dir) ?? [])[applied.length - 1];
	return last ? readSnapshot<PostgresSnapshot>(dir, last) : POSTGRES.empty;
}

async function refuseOtherShape(
	client: Client,
	held: PostgresSnapshot,
): Promise<void> {
	const missing: string[] = [];
	for (const { table, columns } of shapeOf(held)) {
		const { rows } = await client.query<{ name: string }>(
			"select attname as name from pg_catalog.pg_attribute where attrelid = to_regclass($1) and attnum > 0 and not attisdropped",
			[table],
		);
		const has = new Set(rows.map((row) => row.name));
		if (has.size === 0) missing.push(`the table ${table}`);
		else
			missing.push(
				...columns
					.filter((column) => !has.has(column))
					.map((column) => `the column "${column}" of ${table}`),
			);
	}
	if (missing.length > 0)
		throw new Error(
			`The database was changed outside slotform: it lacks ${missing.join(", ")}. Nothing was changed: \`slotform db reset\` empties it.`,
		);
}

async function lossesOf(
	client: Client,
	drops: PostgresDrops,
): Promise<string[]> {
	const count = async (sql: string): Promise<number> =>
		Number((await client.query<{ n: string }>(sql)).rows[0]?.n ?? 0);
	const losses: string[] = [];
	for (const table of drops.tables)
		losses.push(
			`drops the table ${table} and its ${plural(await count(`select count(*) as n from ${table}`), "row")}`,
		);
	for (const { table, column } of drops.columns)
		losses.push(
			`drops the column "${column}" of ${table} and its ${plural(await count(`select count(${ident(column)}) as n from ${table}`), "value")}`,
		);
	return [...losses, ...drops.others];
}

const RECORD = [
	`create schema if not exists "${HISTORY_SCHEMA}"`,
	`create table if not exists ${PUSHED} (sole boolean primary key default true check (sole), snapshot json not null)`,
];

async function push(
	cwd: string,
	url: string,
	dir: string,
	env: NodeJS.ProcessEnv,
	review: ReviewDrops,
): Promise<boolean> {
	const { snapshot: cur } = readSchemaSnapshot<PostgresSnapshot>(
		cwd,
		env,
		"postgresql",
	);
	const target = targetOf(url);
	return withConnection(url, async (client) => {
		const held = await heldSnapshot(client, dir);
		await refuseOtherShape(client, held);
		const statements = await postgresChange(held, cur);
		if (statements.length === 0) return true;
		const losses = await lossesOf(client, postgresDrops(held, cur));
		if (
			losses.length > 0 &&
			!(await review([
				`Push src/schema to ${target}:`,
				...losses.map((line) => `  - ${line}`),
				`  (${plural(statements.length, "statement")}; a renamed table or column is a drop and a create)`,
			]))
		)
			return false;
		try {
			await changing(client, async () => {
				if ((await heldSnapshot(client, dir)).id !== held.id)
					throw new Error("another push changed it meanwhile; push again");
				for (const statement of statements) await client.query(statement);
				for (const statement of RECORD) await client.query(statement);
				await client.query(
					`insert into ${PUSHED} (snapshot) values ($1) on conflict (sole) do update set snapshot = excluded.snapshot`,
					[JSON.stringify(cur)],
				);
			});
		} catch (error) {
			throw new Error(
				`Pushing src/schema to ${target} failed, and nothing was changed: ${isLockWait(error) ? "another session holds a lock it needs" : messageOf(error)}`,
				{ cause: error },
			);
		}
		return true;
	});
}

async function generate(
	cwd: string,
	options: PostgresSettings,
	env: NodeJS.ProcessEnv,
	review: ReviewDrops,
	{ custom, name }: { custom: boolean; name?: string },
): Promise<{ name: string }[] | null> {
	return withMigrationLock(migrationLockPath(cwd), async () => {
		const dir = migrationsDir(cwd, options);
		const broken = existsSync(dir)
			? migrationSetProblems(dir, "postgresql")
			: [];
		if (broken.length > 0)
			throw new Error(
				[
					`Not generating over an incomplete migration set in ${dir}:`,
					...broken.map((problem) => `  - ${problem}`),
				].join("\n"),
			);
		const prev = newestSnapshot(dir, POSTGRES);
		const append = (add: NewMigration<PostgresSnapshot>) =>
			appendMigrations(dir, [add], POSTGRES).map((file) => ({ name: file }));
		if (custom)
			return append({
				name: name ?? "custom",
				sql: CUSTOM_SQL,
				snapshot: { ...prev, id: randomUUID() },
			});
		const { snapshot: cur } = readSchemaSnapshot<PostgresSnapshot>(
			cwd,
			env,
			"postgresql",
		);
		const statements = await postgresChange(prev, cur);
		if (statements.length === 0) return [];
		const dropped = postgresDropLines(postgresDrops(prev, cur));
		if (
			dropped.length > 0 &&
			!(await review([
				`Generate a migration in ${options.migrations} that:`,
				...dropped.map((line) => `  - ${line}`),
				"Old code still reads the dropped shape while a rolling deploy runs and after a rollback.",
				"Generate it only as the contract step, once no running or rollback code reads it.",
			]))
		)
			return null;
		return append({
			name: "schema",
			sql: migrationSql(statements),
			snapshot: cur,
		});
	});
}

interface Scratch {
	url: string;
	name: string;
	remove(): Promise<void>;
}

async function createScratch(url: string, purpose: string): Promise<Scratch> {
	const name = `slotform_${purpose}_${randomBytes(6).toString("hex")}`;
	await withConnection(url, async (client) => {
		await client.query(`create database ${ident(name)}`).catch((error) => {
			throw new Error(
				`Could not create a scratch database beside ${targetOf(url)}: ${messageOf(error)}. Its role needs CREATEDB; no other database is touched.`,
				{ cause: error },
			);
		});
	});
	return {
		name,
		url: onDatabase(url, name),
		remove: () =>
			withConnection(url, async (client) => {
				await client.query(
					`drop database if exists ${ident(name)} with (force)`,
				);
			}),
	};
}

const checksOf = (
	cwd: string,
	options: PostgresSettings,
	env: NodeJS.ProcessEnv,
): readonly MigrationCheck[] => {
	const dir = migrationsDir(cwd, options);
	return [
		{
			problem: "incomplete migration set",
			code: "DB_MIGRATION_SET",
			pass: "The migrations are a complete ordered set.",
			run() {
				if (!existsSync(dir)) return null;
				const problems = [
					...migrationSetProblems(dir, "postgresql"),
					...missingSnapshots(dir),
				];
				if (problems.length === 0) return null;
				return [
					`The migrations in ${options.migrations} are not a complete ordered set:`,
					...problems.map((problem) => `  - ${problem}`),
					"Restore the missing files from version control. Never hand-edit the journal.",
				].join("\n");
			},
		},
		{
			problem: "drift",
			code: "DB_DRIFT",
			pass: "No schema drift.",
			async run() {
				const { snapshot } = readSchemaSnapshot<PostgresSnapshot>(
					cwd,
					env,
					"postgresql",
				);
				const change = await postgresChange(
					newestSnapshot(dir, POSTGRES),
					snapshot,
				);
				return change.length === 0
					? null
					: "Schema drift: `src/schema` has changes with no committed migration. Run `slotform db generate` and commit the migration.";
			},
		},
		{
			problem: "migration does not apply",
			code: "DB_MIGRATION_FAILS",
			pass: "Every migration applies to an empty database.",
			async run() {
				if (migrationFiles(dir).length === 0) return null;
				const scratch = await createScratch(
					databaseUrl(options.urlVar, env),
					"check",
				);
				try {
					await applyPostgresMigrations(scratch.url, dir);
					return null;
				} catch (error) {
					return [
						`The committed migrations fail to build a database from nothing: ${messageOf(error)}`,
						"",
						"Fix the schema and run `slotform db generate` again, or, for a migration not yet applied anywhere, correct the statement in the file.",
					].join("\n");
				} finally {
					await scratch.remove();
				}
			},
		},
	];
};

const SCHEMAS = `select n.nspname as schema, count(c.oid) filter (where c.relkind in ('r', 'p')) as tables, count(c.oid) filter (where c.relkind in ('v', 'm')) as views
from pg_catalog.pg_namespace n left join pg_catalog.pg_class c on c.relnamespace = n.oid
where n.nspname <> 'information_schema' and n.nspname !~ '^pg_'
group by n.nspname order by n.nspname`;

interface HeldSchema {
	schema: string;
	tables: string;
	views: string;
}

async function reset(url: string, review: ReviewDrops): Promise<boolean> {
	return withConnection(url, async (client) => {
		const read = async () =>
			(await client.query<HeldSchema>(SCHEMAS)).rows.filter(
				(held) =>
					held.schema !== "public" || held.tables !== "0" || held.views !== "0",
			);
		const held = await read();
		if (held.length === 0) return true;
		const ok = await review([
			`Reset drops every schema of ${targetOf(url)} and everything in it:`,
			...held.map(
				({ schema, tables, views }) =>
					`  - "${schema}": ${tables} table(s), ${views} view(s)`,
			),
			"Stop any server using it first. Its roles, its extensions outside these schemas and every other database are untouched. Recovery: a dump taken before this.",
		]);
		if (!ok) return false;
		await changing(client, async () => {
			if (JSON.stringify(await read()) !== JSON.stringify(held))
				throw new Error(
					"The database changed since this reset was reviewed: nothing was dropped. Review it again.",
				);
			for (const { schema } of held)
				await client.query(`drop schema ${ident(schema)} cascade`);
			await client.query("create schema if not exists public");
			await client.query("grant usage on schema public to public");
		});
		return true;
	});
}

export function postgresTooling(
	cwd: string,
	settings: PostgresSettings,
	env: NodeJS.ProcessEnv,
): DatabaseTooling {
	const dir = migrationsDir(cwd, settings);
	const url = () => databaseUrl(settings.urlVar, env);
	return {
		target: () => targetOf(url()),
		push: async (review) => push(cwd, url(), dir, env, review),
		generate: (review, options) =>
			generate(cwd, settings, env, review, options),
		apply: async () => applyPostgresMigrations(url(), dir),
		async status() {
			const { applied, pending, divergence } = await inspectPostgresMigrations(
				url(),
				dir,
			);
			const list = (tags: string[]) =>
				tags.length === 0 ? "none" : tags.join(", ");
			return {
				target: targetOf(url()),
				lines: [`Applied: ${list(applied)}`, `Pending: ${list(pending)}`],
				problem: divergence,
			};
		},
		checks: checksOf(cwd, settings, env),
		reset: async (review) => reset(url(), review),
		planSeed: async ({ prune }) =>
			planSeed(cwd, url(), { prune, fresh: false }),
		executeSeed: async (plan) => executeSeed(url(), plan),
		async scratch({ entry }) {
			if (entry && !env[settings.urlVar]) return { env: {} };
			if (migrationFiles(dir).length === 0) throw new Error(NOTHING_COMMITTED);
			const scratch = await createScratch(url(), "serve");
			try {
				await applyPostgresMigrations(scratch.url, dir);
				const plan = await planSeed(cwd, scratch.url, {
					prune: true,
					fresh: true,
				});
				if (plan) await executeSeed(scratch.url, plan);
			} catch (error) {
				await scratch.remove();
				throw error;
			}
			return {
				env: { [settings.urlVar]: scratch.url },
				leaves: {
					label: `the PostgreSQL database "${scratch.name}"`,
					remove: scratch.remove,
				},
			};
		},
	};
}
