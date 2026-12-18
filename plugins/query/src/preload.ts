import { readsOf, type Selection } from "@slotform/ui-core/read";
import type { QueryClient } from "@tanstack/react-query";
import { skipToken } from "@tanstack/react-query";
import { pagesOptionsOf, queryOptionsOf } from "./read.ts";

export function preload(
	client: QueryClient,
	...selections: readonly Selection<unknown>[]
): void {
	const seen = new Set<string>();
	for (const r of selections.flatMap(readsOf)) {
		if (seen.has(r.key)) continue;
		seen.add(r.key);
		const options = queryOptionsOf(r);
		if (
			r.kind === "stream" ||
			options.meta?.lifetime === "observed" ||
			options.queryFn === skipToken ||
			options.enabled === false
		) {
			continue;
		}
		void (r.kind === "pages"
			? client.prefetchInfiniteQuery(pagesOptionsOf(r))
			: client.prefetchQuery(options));
	}
}
