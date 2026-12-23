import type { BaseContext } from "@slotform/api/runtime";
import type { Column, InferSelectModel, SQL, Table } from "@slotform/db/orm";
import type {
	member,
	organization as organizationTable,
} from "./schema/organization.ts";

type ScopeTable = Table & { id: Column };

type Slug = Column | "slug";

export interface Scope<
	TName extends string = string,
	TContext = unknown,
	TSlug extends Slug | null = Slug | null,
> {
	readonly name: TName;
	/** The scope's table; null for the organization, whose table is auth's own in the database the app runs on. */
	readonly table: ScopeTable | null;
	readonly parent: readonly [Scope, Column] | null;
	readonly slug: TSlug;
	readonly where: ((member: MemberRow) => SQL) | null;
	readonly __context?: TContext;
}

export type ScopeContext<S> = S extends Scope<string, infer C> ? C : never;

export type OrganizationRow = InferSelectModel<typeof organizationTable>;
export type MemberRow = InferSelectModel<typeof member>;

export const organization: Scope<
	"organization",
	{ organization: OrganizationRow; member: MemberRow },
	"slug"
> = {
	name: "organization",
	table: null,
	parent: null,
	slug: "slug",
	where: null,
};

export interface Membership {
	readonly kind: "membership";
	readonly where: SQL;
}

export function defineMembership(where: SQL): Membership {
	return { kind: "membership", where };
}

type BaseContextKey = keyof {
	[K in keyof BaseContext as string extends K ? never : K]: unknown;
};
const BASE_CONTEXT: Record<BaseContextKey, true> = {
	env: true,
	httpRequest: true,
	reqHeaders: true,
	resHeaders: true,
	executionCtx: true,
	credential: true,
};
const RESERVED = new Set([
	...Object.keys(BASE_CONTEXT),
	"_devMode",
	"db",
	"auth",
	"tenancy",
	"_rateLimiter",
	"_trustedOrigins",
	"user",
	"session",
	"organization",
	"member",
	"oauth",
]);

export function defineScope<
	const TName extends string,
	TTable extends ScopeTable,
	TParent extends Scope,
	const TSlug extends Column | undefined = undefined,
>(def: {
	name: TName;
	table: TTable;
	parent: readonly [TParent, Column];
	slug?: TSlug;
	where?: (member: MemberRow) => SQL;
}): Scope<
	TName,
	ScopeContext<TParent> & { [K in TName]: InferSelectModel<TTable> },
	TSlug extends Column ? TSlug : null
> {
	if (RESERVED.has(def.name)) {
		throw new Error(
			`defineScope: "${def.name}" is a key of the procedure context; pick another scope name.`,
		);
	}
	for (const [role, column] of [
		["parent", def.parent[1]],
		["slug", def.slug],
	] as const) {
		if (column && column.table !== def.table) {
			throw new Error(
				`defineScope("${def.name}"): the ${role} column belongs to another table.`,
			);
		}
	}
	return {
		name: def.name,
		table: def.table,
		parent: def.parent,
		slug: (def.slug ?? null) as TSlug extends Column ? TSlug : null,
		where: def.where ?? null,
	};
}
