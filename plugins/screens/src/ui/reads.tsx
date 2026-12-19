import { isStreamQuery } from "@slotform/query/read";
import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import type { PreviewPartFactory } from "./part.ts";

let current: QueryClient | undefined;

function RememberClient() {
	const client = useQueryClient();
	useEffect(() => {
		current = client;
		return () => {
			if (current === client) current = undefined;
		};
	}, [client]);
	return null;
}

const reads: PreviewPartFactory = () => ({
	Observer: RememberClient,
	pending: () =>
		current
			?.getQueryCache()
			.findAll({ fetchStatus: "fetching" })
			.filter((query) => !isStreamQuery(query)).length ?? 0,
});

export default reads;
