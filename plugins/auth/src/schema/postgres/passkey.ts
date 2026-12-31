import { passkey as definition } from "../passkey-tables.ts";
import { postgresTables } from "../postgres.ts";
import { relatePasskey } from "../relations.ts";
import { user } from "./index.ts";

export const { passkey } = postgresTables(definition, { user });

export const { passkeyRelations } = relatePasskey({ passkey, user });
