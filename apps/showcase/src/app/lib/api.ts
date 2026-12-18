import { createApi } from "@slotform/query/tanstack-query";
import type { AppRouter } from "../../../.slotform/worker";

export const api = createApi<AppRouter>();
