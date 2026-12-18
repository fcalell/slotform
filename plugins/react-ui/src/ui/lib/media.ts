import { DESKTOP_MEDIA } from "@slotform/react-ui/density";
import { createStore } from "@slotform/ui-core/store";
import { useSyncExternalStore } from "react";

let fine: MediaQueryList | undefined;

function fineQuery(): MediaQueryList {
	fine ??= matchMedia(DESKTOP_MEDIA);
	return fine;
}

function coarseNow(): boolean {
	const pinned = document.documentElement.dataset.density;
	if (pinned === "touch") return true;
	if (pinned === "desktop") return false;
	return !fineQuery().matches;
}

const density = createStore(undefined, {
	source: (store) => {
		const query = fineQuery();
		query.addEventListener("change", store.emit);
		const pin = new MutationObserver(store.emit);
		pin.observe(document.documentElement, {
			attributeFilter: ["data-density"],
		});
		return () => {
			query.removeEventListener("change", store.emit);
			pin.disconnect();
		};
	},
});

/** The primary pointer is coarse (or the density is pinned to touch): it sizes targets and picks gestures, never the arrangement, which follows the space (`useFits`). */
export function useCoarse(): boolean {
	return useSyncExternalStore(density.subscribe, coarseNow, () => false);
}

const REDUCED = "(prefers-reduced-motion: reduce)";

const reduced = createStore(undefined, {
	source: (store) => {
		const query = matchMedia(REDUCED);
		query.addEventListener("change", store.emit);
		return () => query.removeEventListener("change", store.emit);
	},
});

export const reducedNow = (): boolean => matchMedia(REDUCED).matches;

export function useReducedMotion(): boolean {
	return useSyncExternalStore(reduced.subscribe, reducedNow, () => false);
}
