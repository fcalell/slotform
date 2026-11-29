import { createClient } from "@slotform/api/client";
import { createVersionGatedFetch } from "@slotform/expo/client";
import { createApiQueryUtils } from "@slotform/query/tanstack-query";
import type { AppRouter } from "../../.slotform/worker";

const client = createClient<AppRouter>({
	url: `${process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8787"}/rpc`,
	fetch: createVersionGatedFetch(),
});

export const orpc = createApiQueryUtils(client);
