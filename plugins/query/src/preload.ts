import { readsOf, type Selection } from "@slotform/ui-core/read";
import type { QueryClient } from "@tanstack/react-query";
import { skipToken } from "@tanstack/react-query";
import { pagesOptionsOf, queryOptionsOf } from "./read.ts";

function start(
	client: QueryClient,
	selections: readonly Selection<unknown>[],
): Promise<void>[] {
	const seen = new Set<string>();
	const started: Promise<void>[] = [];
	for (const r of selections.flatMap(readsOf)) {
		if (seen.has(r.key)) continue;
		seen.add(r.key);
		const options = queryOptionsOf(r);
		if (
			r.kind === "stream" ||
			r.kind === "send" ||
			options.meta?.lifetime === "observed" ||
			options.queryFn === skipToken ||
			options.enabled === false
		) {
			continue;
		}
		started.push(
			r.kind === "pages"
				? client.prefetchInfiniteQuery(pagesOptionsOf(r))
				: client.prefetchQuery(options),
		);
	}
	return started;
}

/** Starts each distinct read under the selections and returns at once, so navigation is never held. */
export function preload(
	client: QueryClient,
	...selections: readonly Selection<unknown>[]
): void {
	start(client, selections);
}

/** Starts the reads as `preload` does and settles once each has answered or failed, for a loader that holds navigation until the route's head can draw. A failure settles too: the route mounts and draws it. */
export async function hold(
	client: QueryClient,
	...selections: readonly Selection<unknown>[]
): Promise<void> {
	await Promise.all(start(client, selections));
}
