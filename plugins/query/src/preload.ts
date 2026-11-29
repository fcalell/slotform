import { readsOf, type Selection } from "@slotform/ui-core/read";
import type { QueryClient } from "@tanstack/react-query";
import { skipToken } from "@tanstack/react-query";
import { isPagesOptions } from "./read.ts";

export function preload(
	client: QueryClient,
	...selections: readonly Selection<unknown>[]
): void {
	const seen = new Set<string>();
	for (const r of selections.flatMap(readsOf)) {
		if (seen.has(r.key)) continue;
		seen.add(r.key);
		const { options } = r;
		if (
			r.kind === "stream" ||
			options.queryFn === skipToken ||
			options.enabled === false
		) {
			continue;
		}
		void (isPagesOptions(options)
			? client.prefetchInfiniteQuery(options)
			: client.prefetchQuery(options));
	}
}
