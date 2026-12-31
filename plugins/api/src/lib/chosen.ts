import { RefusalError } from "../operation.ts";
import type { MemberReport, Selector, VersionedSelector } from "../schema.ts";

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
