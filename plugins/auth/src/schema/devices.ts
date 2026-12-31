import { devices as definition } from "./devices-tables.ts";
import { user } from "./index.ts";
import { relateDevices } from "./relations.ts";
import { sqliteTables } from "./sqlite.ts";

export const { apikey } = sqliteTables(definition, { user });

export const { apikeyRelations } = relateDevices({ apikey, user });
