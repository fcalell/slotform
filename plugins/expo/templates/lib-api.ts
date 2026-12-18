import type { Destination } from "@slotform/expo/client";
import { createApi } from "@slotform/query/tanstack-query";
import { rpcUrl } from "../../.slotform/native";
import type { AppRouter } from "../../.slotform/worker";

export function apiFor(destination: Destination) {
	return createApi<AppRouter>({
		url: rpcUrl(destination),
		fetch: destination.fetch,
	});
}
