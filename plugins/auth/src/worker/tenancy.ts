import { and, eq, type SQL, sql } from "@slotform/db/orm";
import type { MemberRow, Membership, Scope, ScopeContext } from "../scope.ts";
import type { MemberOrganization } from "./outputs.ts";
import { firstOf, type Store, type StoreTables } from "./store.ts";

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

/** The database a tenancy reads: the app's own, with auth's tables as it keeps them. */
export interface TenancyStore {
	readonly db: unknown;
	readonly tables: StoreTables;
}

function tableOf(scope: Scope): NonNullable<Scope["table"]> {
	if (scope.table === null)
		throw new Error(`auth: the scope "${scope.name}" has no table of its own`);
	return scope.table;
}

export function createTenancy(
	store: TenancyStore,
	roles: Record<string, unknown>,
	membership: Membership | null = null,
	pin?: string,
): Tenancy {
	const client = store.db as Store;
	const { organization: organizationTable, member } = store.tables;

	async function resolveOrganization(
		where: SQL,
		userId: string,
	): Promise<{ organization: unknown; member: MemberRow } | null> {
		const row = await firstOf<{ organization: unknown; member: MemberRow }>(
			client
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
				.limit(1),
		);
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
			const table = tableOf(tier);
			const found = await firstOf<{ row: unknown; parentId: unknown }>(
				client
					.select({ row: table, parentId: parentColumn })
					.from(table)
					.where(eq(table.id, tierId))
					.limit(1),
			);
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
			const table = tableOf(below);
			const visible = await firstOf(
				client
					.select({ id: table.id })
					.from(table)
					.where(
						and(
							eq(table.id, rowId),
							under,
							below.where ? sql`(${below.where(root.member)})` : undefined,
						),
					)
					.limit(1),
			);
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
			if (scope.parent === null || scope.slug === "slug") {
				return resolveOrganization(
					eq(organizationTable.slug, slug),
					userId,
				) as Promise<ScopeContext<S> | null>;
			}
			if (parentId === undefined) return null;
			const table = tableOf(scope);
			const found = await firstOf<{ id: string }>(
				client
					.select({ id: table.id })
					.from(table)
					.where(and(eq(scope.slug, slug), eq(scope.parent[1], parentId)))
					.limit(1),
			);
			return found ? resolve(scope, found.id, userId) : null;
		},
		organizations: (userId) =>
			memberOrganizations(store, membership, userId).then((rows) =>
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
	store: TenancyStore,
	membership: Membership | null,
	userId: string,
): Promise<MemberOrganization[]> {
	const { organization: organizationTable, member } = store.tables;
	return (await (store.db as Store)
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
		.orderBy(organizationTable.name)) as MemberOrganization[];
}

export async function listOrganizations(
	store: TenancyStore,
	membership: Membership | null,
	userId: string,
): Promise<string[]> {
	return (await memberOrganizations(store, membership, userId)).map(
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
