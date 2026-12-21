import { and, type SQL, sql } from "drizzle-orm";
import { RefusalError, refuse } from "../operation.ts";
import type { MemberReport, Selector } from "../schema.ts";
import { membership } from "./membership.ts";
import { matching, type WindowOptions } from "./window.ts";

type Ids = readonly string[] | Promise<readonly string[]>;

/** Where a selection's members are found: the rows the caller may act on now. */
export interface MemberSource<Q> {
	/** Every row the read's query matches that the caller may act on now, as the read's list procedure filters it. */
	matching: (query: Q) => Ids;
	/** Those of the ids named that the caller may act on now. */
	reached: (ids: readonly string[]) => Ids;
}

/** The members a mutation acts on, and those named it never will: an id that left the caller's reach. */
export interface Chosen {
	members: readonly string[];
	untouched: readonly string[];
}

/** The sentence a query selection is refused with when the rows its query matches are no longer the ones reviewed. */
export const SELECTION_CHANGED =
	"The selection changed since it was reviewed. Review it again.";

/** The members a selection names, within what the caller may act on now: `{ ids }` those the caller still reaches, the rest untouched; `{ query, except, membership }` every row the query matches but the excepted, only while those rows still have the reviewed membership. A row added, removed or moved in or out of the caller's reach since the review refuses the whole selection with `SELECTION_CHANGED` and applies nothing, so an unreviewed row is never acted on. */
export async function chosen<Q>(
	selection: Selector<Q>,
	source: MemberSource<Q>,
): Promise<Chosen> {
	if ("ids" in selection) {
		const named = [...new Set(selection.ids)];
		const reach = new Set(await source.reached(named));
		return {
			members: named.filter((id) => reach.has(id)),
			untouched: named.filter((id) => !reach.has(id)),
		};
	}
	const every = await source.matching(selection.query);
	if ((await membership(every)) !== selection.membership) {
		throw refuse(SELECTION_CHANGED);
	}
	const except = new Set(selection.except);
	return { members: every.filter((id) => !except.has(id)), untouched: [] };
}

export interface SqlMembersOptions<Q>
	extends Pick<WindowOptions, "db" | "idColumn" | "join"> {
	/** The where clause of the read's query, the one its list procedure builds from the same input. */
	where: (query: Q) => SQL | undefined;
	/** The rows the caller may act on now, whatever the selection names: the scope and access condition the list procedure adds to its query (`eq(tasks.ownerId, context.session.user.id)`). */
	permitted: SQL;
}

function idList(ids: readonly string[]): SQL {
	return sql`(select value from json_each(${JSON.stringify(ids)}))`;
}

/** A `MemberSource` over a table, in id order: the rows its list procedure's `where` and `permitted` match, through the same joins. Each list of ids binds one value, whatever its length. */
export function sqlMembers<Q>(options: SqlMembersOptions<Q>): MemberSource<Q> {
	const { idColumn, permitted } = options;
	const ids = async (where: SQL | undefined) =>
		(
			(await matching(options, and(permitted, where)).orderBy(idColumn)) as {
				id: string;
			}[]
		).map((row) => row.id);
	return {
		matching: (query) => ids(options.where(query)),
		reached: (named) => ids(sql`${idColumn} in ${idList(named)}`),
	};
}

/** Acts on each member in turn and reports how each ended, never acting on one twice or on one outside `chosen`. `act` resolves `true` once it applied and `false` when the member was gone by then (untouched). A refusal leaves that member untouched and goes on. Any other failure leaves it unknown and stops, every member after it untouched. An act that applies to every member at once proves its one result instead. */
export async function eachMember(
	chosen: Chosen,
	act: (id: string) => Promise<boolean>,
): Promise<MemberReport> {
	const report: MemberReport = {
		applied: [],
		untouched: [...chosen.untouched],
		unknown: [],
	};
	for (const [at, id] of chosen.members.entries()) {
		try {
			((await act(id)) ? report.applied : report.untouched).push(id);
		} catch (error) {
			if (error instanceof RefusalError) {
				report.untouched.push(id);
				continue;
			}
			console.error(`[api] acting on ${id} failed:`, error);
			report.unknown.push(id);
			report.untouched.push(...chosen.members.slice(at + 1));
			break;
		}
	}
	return report;
}
