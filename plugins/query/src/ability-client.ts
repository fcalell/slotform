import {
	type AbilityTuple,
	createMongoAbility,
	type MongoAbility,
	type MongoQuery,
	type RawRuleOf,
} from "@casl/ability";
import { type PackRule, unpackRules } from "@casl/ability/extra";
import { getRegisteredApiClient, isMissing } from "@slotform/api/client";
import { type AbilityMark, ORG_RULES_PATH } from "@slotform/api/wire";
import {
	combine,
	isStandIn,
	placeholderData,
	type Query,
	type Selection,
} from "@slotform/ui-core/read";
import { read } from "./read.ts";

export type PackedRulesLike = readonly unknown[];

/** A record's packed rules as its procedure returns `packAbility(...)`: marked with the ability's `[action, subject]` pairs, which type the ability rebuilt over them. */
export type RecordRules<Tuple extends AbilityTuple> = PackedRulesLike &
	AbilityMark<Tuple>;

function unpack(rules: PackedRulesLike): RawRuleOf<MongoAbility>[] {
	return unpackRules(rules as unknown as PackRule<RawRuleOf<MongoAbility>>[]);
}

function registeredRoute(
	path: readonly string[],
	caller: string,
): (input: unknown) => Promise<unknown> {
	const client = getRegisteredApiClient();
	if (client === undefined) {
		throw new Error(
			`${caller}: no api client registered -- call \`createClient(...)\` ` +
				`(@slotform/api/client) before ${caller} runs.`,
		);
	}
	return path.reduce<unknown>(
		(node, segment) => (node as Record<string, unknown>)[segment],
		client,
	) as (input: unknown) => Promise<unknown>;
}

async function fetchOrgRules(organizationId: string): Promise<PackedRulesLike> {
	const route = registeredRoute(ORG_RULES_PATH, "useAbility()");
	try {
		const response = (await route({ organizationId })) as {
			rules: PackedRulesLike;
		};
		return response.rules;
	} catch (error) {
		if (isMissing(error)) return [];
		throw error;
	}
}

const DENY_ALL: MongoAbility = createMongoAbility([]);
const EMPTY_RULES: PackedRulesLike = [];
const compositionCache = new WeakMap<
	PackedRulesLike,
	WeakMap<PackedRulesLike, MongoAbility>
>();

export function composeAbility(
	orgRules: PackedRulesLike | undefined,
	recordRules?: PackedRulesLike | undefined,
): MongoAbility {
	if (!orgRules && !recordRules) return DENY_ALL;

	const org = orgRules ?? EMPTY_RULES;
	const record = recordRules ?? EMPTY_RULES;

	let byRecord = compositionCache.get(org);
	if (!byRecord) {
		byRecord = new WeakMap();
		compositionCache.set(org, byRecord);
	}

	let ability = byRecord.get(record);
	if (!ability) {
		ability = createMongoAbility<AbilityTuple, MongoQuery>([
			...unpack(org),
			...unpack(record),
		]);
		byRecord.set(record, ability);
	}
	return ability;
}

function orgRulesQueryKey(organizationId: string) {
	return [ORG_RULES_PATH, { input: { organizationId } }] as const;
}

export function orgRules(
	organizationId: string | undefined,
): Query<PackedRulesLike> {
	return read<PackedRulesLike>({
		queryKey: orgRulesQueryKey(organizationId ?? ""),
		queryFn: () => fetchOrgRules(organizationId ?? ""),
		enabled: organizationId !== undefined,
		staleTime: Infinity,
		meta: { ambient: true },
		...(organizationId === undefined && { initialData: [] }),
	});
}

const composed = (
	rules: PackedRulesLike,
	record?: PackedRulesLike,
): MongoAbility =>
	isStandIn(rules)
		? (placeholderData() as MongoAbility)
		: composeAbility(rules, record);

export function ability<Tuple extends AbilityTuple = AbilityTuple>(
	organizationId: string | undefined,
	record?: Selection<RecordRules<Tuple> | undefined>,
): Selection<MongoAbility<Tuple>>;
export function ability(
	organizationId: string | undefined,
	record?: Selection<PackedRulesLike | undefined>,
): Selection<MongoAbility> {
	const rules = orgRules(organizationId);
	return record
		? combine([rules, record], (r, rec) => composed(r, rec))
		: rules.at((r) => composed(r));
}
