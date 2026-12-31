import { devices } from "./devices-tables.ts";
import type { Tables } from "./fields.ts";
import { oauth } from "./oauth-tables.ts";
import { passkey } from "./passkey-tables.ts";
import { identity, organization } from "./tables.ts";

interface TableOptions {
	organization?: unknown;
	passkey?: unknown;
	mcp?: boolean;
	devices?: boolean;
}

const TABLE_SETS: readonly {
	option: keyof TableOptions | null;
	module: string;
	tables: Tables;
}[] = [
	{ option: null, module: "", tables: identity },
	{
		option: "organization",
		module: "/organization",
		tables: organization,
	},
	{ option: "passkey", module: "/passkey", tables: passkey },
	{ option: "mcp", module: "/oauth", tables: oauth },
	{ option: "devices", module: "/devices", tables: devices },
];

export const setsOf = (options: TableOptions) =>
	TABLE_SETS.filter(
		(set) => set.option === null || Boolean(options[set.option]),
	);

/** The name each enabled table is exported under. */
export const tableNamesOf = (options: TableOptions): string[] =>
	setsOf(options).flatMap((set) => Object.keys(set.tables));

export const SCHEMA = {
	sqlite: "@slotform/auth/schema",
	postgres: "@slotform/auth/schema/postgres",
};

/** The modules a schema file re-exports for the enabled options, in the database the app runs on. */
export const schemaModulesOf = (
	options: TableOptions,
	dialect: keyof typeof SCHEMA,
): string[] => setsOf(options).map((set) => `${SCHEMA[dialect]}${set.module}`);
