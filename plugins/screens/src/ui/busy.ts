import { isStreamQuery } from "@slotform/query/read";
import type { QueryClient } from "@tanstack/react-query";

export const fetchingReads = (client: QueryClient | undefined): number =>
	client
		?.getQueryCache()
		.findAll({ fetchStatus: "fetching" })
		.filter((query) => !isStreamQuery(query)).length ?? 0;
