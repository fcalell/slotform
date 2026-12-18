import { createVersionGatedFetch } from "@slotform/expo/client";
import { createApi } from "@slotform/query/tanstack-query";
import type { AppRouter } from "../../.slotform/worker";

export const api = createApi<AppRouter>({
	url: `${process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8787"}/rpc`,
	fetch: createVersionGatedFetch(),
});
