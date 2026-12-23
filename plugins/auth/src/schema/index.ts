import { relateIdentity } from "./relations.ts";
import { sqliteTables } from "./sqlite.ts";
import { identity as definition } from "./tables.ts";

export const { user, session, account, verification } =
	sqliteTables(definition);

export const { userRelations, sessionRelations, accountRelations } =
	relateIdentity({ user, session, account });
