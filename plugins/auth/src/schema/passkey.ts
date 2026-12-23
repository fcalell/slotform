import { user } from "./index.ts";
import { relatePasskey } from "./relations.ts";
import { sqliteTables } from "./sqlite.ts";
import { passkey as definition } from "./tables.ts";

export const { passkey } = sqliteTables(definition, { user });

export const { passkeyRelations } = relatePasskey({ passkey, user });
