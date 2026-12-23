import { user } from "./index.ts";
import { relateOrganization } from "./relations.ts";
import { sqliteTables } from "./sqlite.ts";
import { organization as definition } from "./tables.ts";

export const { organization, member, invitation } = sqliteTables(definition, {
	user,
});

export const { organizationRelations, memberRelations, invitationRelations } =
	relateOrganization({ organization, member, invitation, user });
