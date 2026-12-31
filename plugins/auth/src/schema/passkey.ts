import { user } from "./index.ts";
import { passkey as definition } from "./passkey-tables.ts";
import { relatePasskey } from "./relations.ts";
import { sqliteTables } from "./sqlite.ts";

export const { passkey } = sqliteTables(definition, { user });

export const { passkeyRelations } = relatePasskey({ passkey, user });
