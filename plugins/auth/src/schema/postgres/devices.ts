import { devices as definition } from "../devices-tables.ts";
import { postgresTables } from "../postgres.ts";
import { relateDevices } from "../relations.ts";
import { user } from "./index.ts";

export const { apikey } = postgresTables(definition, { user });

export const { apikeyRelations } = relateDevices({ apikey, user });
