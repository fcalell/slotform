import { postgresTables } from "../postgres.ts";
import { relateOrganization } from "../relations.ts";
import { organization as definition } from "../tables.ts";
import { user } from "./index.ts";

export const { organization, member, invitation } = postgresTables(definition, {
	user,
});

export const { organizationRelations, memberRelations, invitationRelations } =
	relateOrganization({ organization, member, invitation, user });
