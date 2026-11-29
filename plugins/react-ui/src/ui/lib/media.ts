import { DESKTOP_MEDIA } from "@slotform/react-ui/density";
import { createStore } from "@slotform/ui-core/store";
import { createContext, use, useSyncExternalStore } from "react";

let desktop: MediaQueryList | undefined;

function desktopQuery(): MediaQueryList {
	desktop ??= matchMedia(DESKTOP_MEDIA);
	return desktop;
}

function touchNow(): boolean {
	const pinned = document.documentElement.dataset.density;
	if (pinned === "room" || pinned === "touch") return true;
	if (pinned === "desktop") return false;
	return !desktopQuery().matches;
}

const density = createStore(undefined, {
	source: (store) => {
		const query = desktopQuery();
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

export const DistanceContext = createContext(false);

export function useTouch(): boolean {
	const far = use(DistanceContext);
	const touch = useSyncExternalStore(density.subscribe, touchNow, () => false);
	return far || touch;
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
