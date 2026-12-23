import { user } from "./index.ts";
import { relateDevices } from "./relations.ts";
import { sqliteTables } from "./sqlite.ts";
import { devices as definition } from "./tables.ts";

export const { apikey } = sqliteTables(definition, { user });

export const { apikeyRelations } = relateDevices({ apikey, user });
