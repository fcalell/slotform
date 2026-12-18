import { SCHEMA } from "virtual:slotform-schema";
import { createClient } from "@slotform/api/client";
import { createApiQueryUtils } from "@slotform/query/tanstack-query";
import type { AppRouter } from "../../../.slotform/worker";

const api = createClient<AppRouter>({ schema: SCHEMA });
export const orpc = createApiQueryUtils(api);
