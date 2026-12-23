import { and, is, type SQL, sql } from "drizzle-orm";
import { PgTransaction } from "drizzle-orm/pg-core";
import { RefusalError } from "../operation.ts";
import type { MemberReport, Selector, VersionedSelector } from "../schema.ts";
import {
	idList,
	isPg,
	rowsOf,
	type Source,
	type SqlColumn,
	totalOf,
} from "./sql.ts";

type Promisable<T> = T | Promise<T>;

/** One row a selection may act on: its id, and the revision it is at, null for a record that keeps none. */
export interface Member {
	readonly id: string;
	readonly revision: string | null;
}

/** A row of a versioned record. */
export interface VersionedMember extends Member {
	readonly revision: string;
}

/** The selection a source's members are chosen by: one of versioned records names the revision of each id ticked. */
export type SelectorOf<Q, M extends Member> = M extends VersionedMember
	? VersionedSelector<Q>
	: Selector<Q>;

/** Where a selection's members are found: the rows the caller may act on now. `hold` asks for them to stand still until the write that acts on them commits. */
export interface MemberSource<Q, M extends Member = Member> {
	/** Every row the read's query matches that the caller may act on now, as the read's list procedure filters it. */
	matching(query: Q, hold?: boolean): Promisable<readonly M[]>;
	/** Those of the ids named that the caller may act on now. */
	reached(ids: readonly string[], hold?: boolean): Promisable<readonly M[]>;
}

/** The members a mutation acts on, as they stood when the reviewed selection was found unchanged: `members` less the exceptions, `reviewed` every one the review covered, and the query they came from, null for ids ticked. */
export interface Chosen<Q = unknown, M extends Member = Member> {
	readonly members: readonly M[];
	readonly reviewed: readonly M[];
	readonly query: Q | null;
}

/** What a mutation's handler takes as `chosen`: the members a selection names, once it is found to be the one reviewed. */
export type Choose = <Q, M extends Member>(
	selection: NoInfer<SelectorOf<Q, M>>,
	source: MemberSource<Q, M>,
) => Promise<Chosen<Q, M>>;

export interface SqlMembersOptions<
	Q,
	I extends SqlColumn = SqlColumn,
	R extends SqlColumn | undefined = undefined,
> extends Source<I> {
	/** The where clause of the read's query, the one its list procedure builds from the same input. */
	where: (query: Q) => SQL | undefined;
	/** The rows the caller may act on now, whatever the selection names: the scope and access condition the list procedure adds to its query (`eq(tasks.ownerId, context.session.user.id)`). */
	permitted: SQL;
	/** The column of the table a versioned record keeps its revision in. */
	revision?: R;
}

export interface SqlMembers<Q, M extends Member = Member>
	extends MemberSource<Q, M> {
	/** The condition a write over every chosen member carries: the row is one of them, and in this same statement each reviewed row is still there, permitted and at its revision, and the query matches no other. The write touches every member or none: `delete(tasks).where(source.unchanged(chosen)).returning({ id: tasks.id })`. */
	unchanged(chosen: Chosen<Q, M>): SQL;
}

type MemberAt<R> = R extends SqlColumn ? VersionedMember : Member;

/** A `MemberSource` over a table: the rows its list procedure's `where` and `permitted` match, through the same joins. On PostgreSQL a mutation passes its transaction as `db`, and the members stay locked until it ends. */
export function sqlMembers<
	Q,
	I extends SqlColumn = SqlColumn,
	R extends SqlColumn | undefined = undefined,
>(options: SqlMembersOptions<Q, I, R>): SqlMembers<Q, MemberAt<R>> {
	const { idColumn, permitted } = options;
	const source = {
		db: options.db,
		idColumn,
		join: options.join,
	} as unknown as Source;
	const versioned: SqlColumn | undefined = options.revision;
	const revision = versioned
		? isPg(versioned)
			? sql<string>`${versioned}::text`
			: sql<string>`cast(${versioned} as text)`
		: sql<null>`null`;
	const named = (ids: readonly string[]) =>
		sql`${idColumn} in ${idList(idColumn, ids)}`;

	const read = async (
		where: SQL | undefined,
		hold: boolean,
	): Promise<MemberAt<R>[]> => {
		let query = rowsOf(
			source,
			{ id: idColumn, revision: revision.as("revision") },
			and(permitted, where),
		).orderBy(sql`${idColumn}`);
		if (hold && isPg(idColumn)) {
			if (!is(options.db, PgTransaction)) {
				throw new Error(
					"sqlMembers: choose the members of a write inside its transaction: db.transaction((tx) => chosen(selection, sqlMembers({ db: tx, ... })))",
				);
			}
			query = (
				query as unknown as {
					for(strength: "update", config: { of: unknown }): typeof query;
				}
			).for("update", { of: idColumn.table });
		}
		const rows = (await query) as MemberAt<R>[];
		return [...new Map(rows.map((row) => [row.id, row])).values()];
	};

	const at = (members: readonly Member[]): SQL => {
		if (!versioned) return named(members.map(({ id }) => id));
		const pairs = JSON.stringify(
			members.map(({ id, revision }) => [id, revision]),
		);
		return isPg(idColumn)
			? sql`(${idColumn}, ${revision}) in (select (pair->>0)::${sql.raw(idColumn.getSQLType())}, pair->>1 from json_array_elements(${pairs}::json) as pair)`
			: sql`(${idColumn}, ${revision}) in (select json_extract(value, '$[0]'), json_extract(value, '$[1]') from json_each(${pairs}))`;
	};
	const counts = (where: SQL | undefined, expected: number) =>
		sql`${totalOf(source, and(permitted, where))} = ${expected}`;

	return {
		matching: (query, hold = false) => read(options.where(query), hold),
		reached: (ids, hold = false) => read(named(ids), hold),
		unchanged: ({ members, reviewed, query }) =>
			and(
				named(members.map(({ id }) => id)),
				counts(at(reviewed), reviewed.length),
				query === null
					? undefined
					: counts(options.where(query), reviewed.length),
			) as SQL,
	};
}

/** Acts on each member in turn and reports how each ended, never acting on one twice or on one outside `chosen`. `act` writes only while the member is still permitted and at its revision, and resolves `true` once it applied, `false` when the member had changed or gone by then (untouched). A refusal leaves that member untouched and goes on. Any other failure leaves it unknown and stops, every member after it untouched. An act that applies to every member at once proves its one result instead. */
export async function eachMember<M extends Member>(
	{ members }: Pick<Chosen<unknown, M>, "members">,
	act: (member: M) => Promise<boolean>,
): Promise<MemberReport> {
	const report: MemberReport = { applied: [], untouched: [], unknown: [] };
	for (const [at, member] of members.entries()) {
		try {
			((await act(member)) ? report.applied : report.untouched).push(member.id);
		} catch (error) {
			if (error instanceof RefusalError) {
				report.untouched.push(member.id);
				continue;
			}
			console.error(`[api] acting on ${member.id} failed:`, error);
			report.unknown.push(member.id);
			report.untouched.push(...members.slice(at + 1).map(({ id }) => id));
			break;
		}
	}
	return report;
}
