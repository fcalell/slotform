import type {
	AbilityTuple,
	AnyMongoAbility,
	ForcedSubject,
	MongoAbility,
	MongoQuery,
	RawRuleOf,
} from "@casl/ability";
import {
	AbilityBuilder,
	subject as caslSubject,
	createMongoAbility,
} from "@casl/ability";
import { type PackRule, packRules, unpackRules } from "@casl/ability/extra";
import { refuse } from "@slotform/api/operation";
import { ROLE_REFUSAL } from "@slotform/api/procedure";
import type { AbilityMark } from "@slotform/api/wire";

type AbilitySubjects = Record<string, Record<string, unknown>>;

type SubjectUnion<Subjects extends AbilitySubjects> = {
	[K in keyof Subjects & string]: [Subjects[K]] extends [never]
		? K
		: K | (Subjects[K] & ForcedSubject<K>);
}[keyof Subjects & string];

type AbilityFor<
	Subjects extends AbilitySubjects,
	Actions extends string = string,
> = MongoAbility<[Actions, SubjectUnion<Subjects>]>;

type ConditionsTail<Fields> = [Fields] extends [never]
	? []
	: [conditions?: MongoQuery<Fields>];

type CanFn<Subjects extends AbilitySubjects, Actions extends string> = <
	K extends keyof Subjects & string,
>(
	action: Actions,
	subjectType: K,
	...conditions: ConditionsTail<Subjects[K]>
) => void;

export function defineAbility<
	Subjects extends AbilitySubjects,
	Actions extends string = string,
>(): {
	can: CanFn<Subjects, Actions>;
	cannot: CanFn<Subjects, Actions>;
	build: () => AbilityFor<Subjects, Actions>;
} {
	const builder = new AbilityBuilder<AbilityFor<Subjects, Actions>>(
		createMongoAbility,
	);
	return {
		can: builder.can as unknown as CanFn<Subjects, Actions>,
		cannot: builder.cannot as unknown as CanFn<Subjects, Actions>,
		build: () => builder.build(),
	};
}

export function subject<
	Fields extends Record<string, unknown>,
	TSubjectType extends string,
>(
	subjectType: TSubjectType,
	row: Fields,
): Fields & ForcedSubject<TSubjectType> {
	return caslSubject(subjectType, row);
}

export function assertCan<TAbility extends AnyMongoAbility>(
	ability: TAbility,
	action: Parameters<TAbility["can"]>[0],
	subjectArg: Parameters<TAbility["can"]>[1],
	opts?: { cloak?: boolean; message?: string },
): void {
	if (ability.can(action, subjectArg)) return;
	if (opts?.cloak) {
		throw refuse("Not found", { reason: "missing" });
	}
	throw refuse(opts?.message ?? ROLE_REFUSAL, { reason: "forbidden" });
}

type PackedConditions = Record<string, unknown> | 0 | undefined;

type PackedRule =
	| [string, string]
	| [string, string, PackedConditions]
	| [string, string, PackedConditions, 1]
	| [string, string, PackedConditions, 1 | 0, string]
	| [string, string, PackedConditions, 1 | 0, string | 0, string];

/** An ability's rules as `packAbility` sends them, marked with its `[action, subject]` pairs so the client's `useAbility` and `ability` type their checks by them. */
export type PackedRuleSet<Tuple extends AbilityTuple = AbilityTuple> =
	PackedRule[] & AbilityMark<Tuple>;

export function packAbility<Tuple extends AbilityTuple>(
	ability: MongoAbility<Tuple>,
): PackedRuleSet<Tuple> {
	return packRules(ability.rules) as PackedRuleSet<Tuple>;
}

export function unpackAbility<Tuple extends AbilityTuple>(
	packed: PackedRuleSet<Tuple>,
): MongoAbility<Tuple> {
	return createMongoAbility<MongoAbility<Tuple>>(
		unpackRules(packed as PackRule<RawRuleOf<MongoAbility<Tuple>>>[]),
	);
}

const FORBIDDEN_ACTION = "manage";
const FORBIDDEN_SUBJECT = "all";

export function compileStatements(
	grants: Record<string, readonly string[]>,
): { action: string; subject: string }[] {
	const rules: { action: string; subject: string }[] = [];
	for (const [resource, actions] of Object.entries(grants)) {
		if (resource === FORBIDDEN_SUBJECT) {
			throw new Error(
				`compileStatements: resource "${FORBIDDEN_SUBJECT}" is a CASL wildcard subject (matches every subject), but better-auth statements treat it as a literal resource name. Compiling it would over-grant client-side — use a specific resource name instead.`,
			);
		}
		for (const action of actions) {
			if (action === FORBIDDEN_ACTION) {
				throw new Error(
					`compileStatements: action "${FORBIDDEN_ACTION}" is a CASL wildcard action (matches every action), but better-auth statements treat it as a literal action name. Compiling it would over-grant client-side — use a specific action name instead.`,
				);
			}
			rules.push({ action, subject: resource });
		}
	}
	return rules;
}
