import { postgresTables } from "../postgres.ts";
import { relateIdentity } from "../relations.ts";
import { identity as definition } from "../tables.ts";

export const { user, session, account, verification } =
	postgresTables(definition);

export const { userRelations, sessionRelations, accountRelations } =
	relateIdentity({ user, session, account });
