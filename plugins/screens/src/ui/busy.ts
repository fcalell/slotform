import { isStreamQuery } from "@slotform/query/read";
import type { QueryClient } from "@slotform/query/tanstack-query";

export const fetchingReads = (client: QueryClient | undefined): number =>
	client
		?.getQueryCache()
		.findAll({ fetchStatus: "fetching" })
		.filter((query) => !isStreamQuery(query)).length ?? 0;
