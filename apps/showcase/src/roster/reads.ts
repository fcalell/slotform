import { read } from "@slotform/query/read";
import type { Query } from "@slotform/ui-core/read";
import type { State } from "@slotform/ui-core/roster";

const HELD: readonly State[] = ["busy", "stale", "paused"];
export const never = () => new Promise<never>(() => {});

export function readIn<T>(
	key: string,
	state: State,
	value: T,
	none: T,
): Query<T> {
	const held = HELD.includes(state);
	return read<T>({
		queryKey: ["example", key, state],
		queryFn: ({ client, queryKey }) => {
			if (state === "loading" || state === "busy") return never();
			if (state === "error" || state === "stale")
				return Promise.reject(new Error("The example read fails."));
			if (state === "paused") {
				client.getQueryCache().find({ queryKey })?.setState({
					fetchStatus: "paused",
				});
				return never();
			}
			return Promise.resolve(state === "empty" ? none : value);
		},
		initialData: held ? value : undefined,
		staleTime: held ? 0 : Number.POSITIVE_INFINITY,
		retry: false,
	});
}
