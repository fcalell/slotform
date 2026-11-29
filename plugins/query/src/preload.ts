import { readsOf, type Selection } from "@slotform/ui-core/read";
import type { QueryClient } from "@tanstack/react-query";
import { skipToken } from "@tanstack/react-query";

export function preload(
	client: QueryClient,
	...selections: readonly Selection<unknown>[]
): void {
	const seen = new Set<string>();
	for (const r of selections.flatMap(readsOf)) {
		if (seen.has(r.key)) continue;
		seen.add(r.key);
		if (
			r.kind === "stream" ||
			r.options.queryFn === skipToken ||
			r.options.enabled === false
		) {
			continue;
		}
		// biome-ignore lint/suspicious/noExplicitAny: a read's options are one type for every output (variance)
		const options = r.options as any;
		void (r.kind === "pages"
			? client.prefetchInfiniteQuery(options)
			: client.prefetchQuery(options));
	}
}
