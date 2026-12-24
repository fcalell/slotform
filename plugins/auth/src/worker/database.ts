import { and, eq, gt, inArray, isNull, or, sql } from "@slotform/db/orm";
import type { BetterAuthOptions, DBAdapter } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { soleOwner } from "./ownership.ts";
import type { AuthStore, GuardedWrite, Store, StoreTables } from "./store.ts";

const DEVICES_MAX = 25;

const OWNER = "owner";

type Where = Parameters<DBAdapter["delete"]>[0]["where"];

function newDevice(
	{ user, apikey }: StoreTables,
	userId: string,
): GuardedWrite {
	const live = and(
		eq(apikey.referenceId, userId),
		or(isNull(apikey.expiresAt), gt(apikey.expiresAt, new Date())),
	);
	return {
		table: apikey,
		target: null,
		allowed: sql`(select count(*) from ${apikey} where ${live}) < ${sql.raw(String(DEVICES_MAX))}`,
		held: { table: user, where: eq(user.id, userId) },
		refused: () =>
			new APIError("BAD_REQUEST", {
				code: "DEVICE_LIMIT",
				message: `At most ${DEVICES_MAX} devices at once. Revoke one first.`,
			}),
	};
}

const other = sql.raw('"other"');

const owns = (role: unknown) =>
	sql`',' || ${role} || ',' like ${sql.raw(`'%,${OWNER},%'`)}`;

function endingOwnership(
	{ organization, member }: StoreTables,
	memberId: string,
): GuardedWrite {
	const target = eq(member.id, memberId);
	return {
		table: member,
		target,
		allowed: sql`(not (${owns(member.role)}) or exists (select 1 from ${member} as ${other} where ${other}."organization_id" = ${member.organizationId} and ${other}."id" <> ${member.id} and ${owns(sql`${other}."role"`)}))`,
		held: {
			table: organization,
			where: inArray(
				organization.id,
				sql`(select ${member.organizationId} from ${member} where ${target})`,
			),
		},
		refused: () =>
			new APIError("BAD_REQUEST", {
				code: "SOLE_OWNER",
				message:
					"An organization keeps at least one owner. Make another member an owner, or delete the organization, first.",
			}),
	};
}

function endingAccount(
	{ user, organization, member }: StoreTables,
	userId: string,
): GuardedWrite {
	return {
		table: user,
		target: eq(user.id, userId),
		allowed: sql`not exists (select 1 from ${member} where ${member.userId} = ${userId} and ${owns(member.role)} and not exists (select 1 from ${member} as ${other} where ${other}."organization_id" = ${member.organizationId} and ${other}."user_id" <> ${userId} and ${owns(sql`${other}."role"`)}))`,
		held: {
			table: organization,
			where: inArray(
				organization.id,
				sql`(select ${member.organizationId} from ${member} where ${member.userId} = ${userId})`,
			),
		},
		refused: soleOwner,
	};
}

function onlyId(where: Where): string | null {
	const [named, ...others] = where;
	return others.length === 0 &&
		named?.field === "id" &&
		(named.operator ?? "eq") === "eq" &&
		typeof named.value === "string"
		? named.value
		: null;
}

const keepsOwner = (role: unknown): boolean =>
	typeof role !== "string" || role.split(",").includes(OWNER);

/** Better Auth's database over the app's own: the device limit and an organization's last owner are decided inside the write that would break them, so two calls at once, on one server or two, admit one. An account is one row to delete: the database takes everything that is the user's along with it. */
export function authDatabase(
	db: object,
	store: AuthStore,
	schema: Record<string, unknown>,
): (options: BetterAuthOptions) => DBAdapter {
	const adapterOn = (on: object) =>
		drizzleAdapter(on, { provider: store.provider, schema });
	return (options) => {
		const adapter = adapterOn(db)(options);
		const guarded = <T>(
			write: GuardedWrite,
			act: (adapter: DBAdapter) => Promise<T>,
		) => store.guard(db as Store, write, (on) => act(adapterOn(on)(options)));
		const held: DBAdapter = {
			...adapter,
			create(args) {
				const holder = args.data.referenceId;
				return args.model === "apikey" && typeof holder === "string"
					? guarded(newDevice(store.tables, holder), (on) => on.create(args))
					: adapter.create(args);
			},
			update(args) {
				const id = args.model === "member" ? onlyId(args.where) : null;
				return id === null || keepsOwner(args.update.role)
					? adapter.update(args)
					: guarded(endingOwnership(store.tables, id), (on) => on.update(args));
			},
			delete(args) {
				const id = onlyId(args.where);
				const ending =
					args.model === "member"
						? endingOwnership
						: args.model === "user" && "member" in schema
							? endingAccount
							: null;
				return id === null || ending === null
					? adapter.delete(args)
					: guarded(ending(store.tables, id), (on) => on.delete(args));
			},
			transaction: (run) => run(held),
		};
		return held;
	};
}
