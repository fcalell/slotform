import { useEffect, useRef } from "react";
import { arrivals } from "../arrive.ts";

/** The keys among `keys` that arrived on their own after the list's first draw (`ready`: its rows are loaded, not painted): those a row enters with when it mounts. */
export function useArrivals(
	keys: readonly string[],
	ready: boolean,
): ReadonlySet<string> {
	const known = useRef<ReadonlySet<string>>(undefined);
	const arrived = ready ? arrivals(known.current, keys) : NONE;
	useEffect(() => {
		if (ready) known.current = new Set(keys);
	}, [ready, keys]);
	return arrived;
}

const NONE: ReadonlySet<string> = new Set();

/** Whether the component has drawn before: false for its first render, true after. */
export function useDrawn(): boolean {
	const drawn = useRef(false);
	useEffect(() => {
		drawn.current = true;
	}, []);
	return drawn.current;
}
