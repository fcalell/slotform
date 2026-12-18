import type { Destination } from "@slotform/expo/client";
import { createApi } from "@slotform/query/tanstack-query";
import { type AppRouter, rpcUrl } from "../../.slotform/native";

export interface Session {
	getCookie(): Promise<string>;
}

export function apiFor(destination: Destination, session?: Session) {
	return createApi<AppRouter>({
		url: rpcUrl(destination),
		fetch: destination.fetch,
		credentials: "omit",
		headers: async (): Promise<Record<string, string>> => {
			const cookie = await session?.getCookie();
			return cookie ? { Cookie: cookie } : {};
		},
	});
}
