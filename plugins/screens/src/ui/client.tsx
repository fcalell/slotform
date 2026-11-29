import {
	type QueryClient,
	useQueryClient,
} from "@slotform/query/tanstack-query";
import { useEffect } from "react";

let current: QueryClient | undefined;

export function storyClient(): QueryClient | undefined {
	return current;
}

export function RememberClient() {
	const client = useQueryClient();
	useEffect(() => {
		current = client;
		return () => {
			if (current === client) current = undefined;
		};
	}, [client]);
	return null;
}
