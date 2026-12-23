import { refuse } from "../operation.ts";
import type { Eligible, QuerySelection } from "../schema.ts";
import { canonical } from "./canonical.ts";
import type { Chosen, Member, MemberSource } from "./chosen.ts";

/** What a review of a selection holds for: who reviewed it, in which scope, for which operation at which contract. */
export interface Review {
	readonly caller: string | null;
	readonly scope: string | null;
	readonly operation: string;
	readonly revision: string | null;
}

const LASTS_MS = 15 * 60_000;
const SNAPSHOT = /^([0-9a-z]{1,11})\.([0-9a-f]{64})$/;

const changed = () =>
	refuse("The selection changed since it was reviewed. Review it again.", {
		reason: "conflict",
	});

async function digest(
	review: Review,
	expires: string,
	query: unknown,
	members: readonly Member[],
): Promise<string> {
	const pairs = members
		.map(({ id, revision }) => [id, revision] as const)
		.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
	const bytes = await crypto.subtle.digest(
		"SHA-256",
		new TextEncoder().encode(canonical({ ...review, expires, query, pairs })),
	);
	return Array.from(new Uint8Array(bytes), (byte) =>
		byte.toString(16).padStart(2, "0"),
	).join("");
}

/** The answer of a selection read: how many members the query has, and the evidence a mutation later finds them unchanged by. It grants nothing. */
export async function snapshotOf(
	review: Review,
	query: unknown,
	members: readonly Member[],
): Promise<Eligible> {
	const expires = (Date.now() + LASTS_MS).toString(36);
	return {
		count: members.length,
		snapshot: `${expires}.${await digest(review, expires, query, members)}`,
	};
}

async function reviewed<Q, M extends Member>(
	review: Review,
	{ query, except, snapshot }: QuerySelection<Q>,
	source: MemberSource<Q, M>,
): Promise<Chosen<Q, M>> {
	const [, expires = "", expected] = SNAPSHOT.exec(snapshot) ?? [];
	if (expected === undefined) {
		throw refuse("Invalid snapshot", { reason: "invalid" });
	}
	if (Number.parseInt(expires, 36) <= Date.now()) {
		throw refuse("The selection was reviewed too long ago. Review it again.", {
			reason: "conflict",
		});
	}
	const every = await source.matching(query, true);
	if ((await digest(review, expires, query, every)) !== expected) {
		throw changed();
	}
	const ids = new Set(every.map(({ id }) => id));
	const left = new Set(except);
	if (left.size !== except.length || except.some((id) => !ids.has(id))) {
		throw refuse("An excepted row is not in the selection", {
			reason: "invalid",
		});
	}
	return {
		members: every.filter(({ id }) => !left.has(id)),
		reviewed: every,
		query,
	};
}

/** The members a selection names, as they stand now, or a refusal before any write when they are not the ones reviewed. */
export async function choose<Q, M extends Member>(
	review: Review,
	selection:
		| { ids: string[]; revisions?: Record<string, string> }
		| QuerySelection<Q>,
	source: MemberSource<Q, M>,
): Promise<Chosen<Q, M>> {
	if (!("ids" in selection)) return reviewed(review, selection, source);
	const { ids, revisions = {} } = selection;
	const members = await source.reached(ids, true);
	const stands = ({ id, revision }: Member) =>
		revision === null ||
		(Object.hasOwn(revisions, id) && revisions[id] === revision);
	if (members.length !== new Set(ids).size || !members.every(stands)) {
		throw changed();
	}
	return { members, reviewed: members, query: null };
}
