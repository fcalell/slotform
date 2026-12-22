import { and, eq, type SQL, sql } from "@slotform/db/orm";
import {
	member,
	organization as organizationTable,
} from "../schema/organization.ts";
import type { MemberRow, Membership, Scope, ScopeContext } from "../scope.ts";
import type { MemberOrganization } from "./outputs.ts";

export interface Tenancy {
	resolve<S extends Scope>(
		scope: S,
		id: string,
		userId: string,
	): Promise<ScopeContext<S> | null>;
	bySlug<S extends Scope>(
		scope: S,
		slug: string,
		parentId: string | undefined,
		userId: string,
	): Promise<ScopeContext<S> | null>;
	can(role: string, permissions: Record<string, readonly string[]>): boolean;
	organizations(userId: string): Promise<MemberOrganization[]>;
}

interface SelectQuery {
	innerJoin(table: unknown, on: unknown): SelectQuery;
	where(condition: unknown): SelectQuery;
	orderBy(order: unknown): SelectQuery;
	get(): unknown;
	all(): unknown;
}

export interface DbClient {
	select(fields: Record<string, unknown>): {
		from(table: unknown): SelectQuery;
	};
}

export function createTenancy(
	db: unknown,
	roles: Record<string, unknown>,
	membership: Membership | null = null,
	pin?: string,
): Tenancy {
	const client = db as DbClient;

	async function resolveOrganization(
		where: SQL,
		userId: string,
	): Promise<{ organization: unknown; member: MemberRow } | null> {
		const row = (await client
			.select({ organization: organizationTable, member })
			.from(member)
			.innerJoin(
				organizationTable,
				eq(member.organizationId, organizationTable.id),
			)
			.where(
				and(
					where,
					eq(member.userId, userId),
					membership ? sql`(${membership.where})` : undefined,
					pin === undefined ? undefined : eq(organizationTable.id, pin),
				),
			)
			.get()) as { organization: unknown; member: MemberRow } | undefined;
		return row ? { organization: row.organization, member: row.member } : null;
	}

	async function resolve<S extends Scope>(
		scope: S,
		id: string,
		userId: string,
	): Promise<ScopeContext<S> | null> {
		const tiers: {
			scope: Scope;
			id: string;
			row: unknown;
			under: SQL;
		}[] = [];
		let tier: Scope = scope;
		let tierId = id;
		while (tier.parent !== null) {
			const [parent, parentColumn] = tier.parent;
			const found = (await client
				.select({ row: tier.table, parentId: parentColumn })
				.from(tier.table)
				.where(eq(tier.table.id, tierId))
				.get()) as { row: unknown; parentId: unknown } | undefined;
			if (!found || typeof found.parentId !== "string") return null;
			tiers.push({
				scope: tier,
				id: tierId,
				row: found.row,
				under: eq(parentColumn, found.parentId),
			});
			tier = parent;
			tierId = found.parentId;
		}
		const root = await resolveOrganization(
			eq(organizationTable.id, tierId),
			userId,
		);
		if (!root) return null;
		const entries: Record<string, unknown> = { ...root };
		for (const { scope: below, id: rowId, row, under } of tiers.reverse()) {
			const visible = await client
				.select({ id: below.table.id })
				.from(below.table)
				.where(
					and(
						eq(below.table.id, rowId),
						under,
						below.where ? sql`(${below.where(root.member)})` : undefined,
					),
				)
				.get();
			if (!visible) return null;
			entries[below.name] = row;
		}
		return entries as ScopeContext<S>;
	}

	return {
		resolve,
		async bySlug<S extends Scope>(
			scope: S,
			slug: string,
			parentId: string | undefined,
			userId: string,
		): Promise<ScopeContext<S> | null> {
			if (scope.slug === null) return null;
			if (scope.parent === null) {
				return resolveOrganization(
					eq(scope.slug, slug),
					userId,
				) as Promise<ScopeContext<S> | null>;
			}
			if (parentId === undefined) return null;
			const found = (await client
				.select({ id: scope.table.id })
				.from(scope.table)
				.where(and(eq(scope.slug, slug), eq(scope.parent[1], parentId)))
				.get()) as { id: string } | undefined;
			return found ? resolve(scope, found.id, userId) : null;
		},
		organizations: (userId) =>
			memberOrganizations(db, membership, userId).then((rows) =>
				pin === undefined ? rows : rows.filter((row) => row.id === pin),
			),
		can(role, permissions) {
			const grants = resolveGrants(role, roles);
			const asked = Object.entries(permissions);
			return (
				asked.length > 0 &&
				asked.every(
					([resource, actions]) =>
						actions.length > 0 &&
						actions.every((action) => grants[resource]?.includes(action)),
				)
			);
		},
	};
}

export async function memberOrganizations(
	db: unknown,
	membership: Membership | null,
	userId: string,
): Promise<MemberOrganization[]> {
	return (await (db as DbClient)
		.select({
			id: organizationTable.id,
			name: organizationTable.name,
			slug: organizationTable.slug,
			logo: organizationTable.logo,
			role: member.role,
		})
		.from(member)
		.innerJoin(
			organizationTable,
			eq(member.organizationId, organizationTable.id),
		)
		.where(
			and(
				eq(member.userId, userId),
				membership ? sql`(${membership.where})` : undefined,
			),
		)
		.orderBy(organizationTable.name)
		.all()) as MemberOrganization[];
}

export async function listOrganizations(
	db: unknown,
	membership: Membership | null,
	userId: string,
): Promise<string[]> {
	return (await memberOrganizations(db, membership, userId)).map(
		(row) => row.id,
	);
}

function grantsOf(role: unknown): Record<string, readonly string[]> | null {
	if (!role || typeof role !== "object") return null;
	if ("statements" in role) {
		const statements = role.statements;
		if (statements && typeof statements === "object") {
			return statements as Record<string, readonly string[]>;
		}
	}
	return role as Record<string, readonly string[]>;
}

export function resolveGrants(
	roleField: string,
	roles: Record<string, unknown>,
): Record<string, readonly string[]> {
	const merged = new Map<string, Set<string>>();
	for (const name of roleField.split(",")) {
		const grants = grantsOf(roles[name]);
		if (!grants) continue;
		for (const [resource, actions] of Object.entries(grants)) {
			const set = merged.get(resource) ?? new Set<string>();
			for (const action of actions) set.add(action);
			merged.set(resource, set);
		}
	}
	return Object.fromEntries(
		[...merged].map(([resource, actions]) => [resource, [...actions]]),
	);
}
