import { createStore } from "@slotform/ui-core/store";
import {
	createContext,
	type MouseEvent,
	use,
	useSyncExternalStore,
} from "react";
import { NOOP } from "./noop.ts";

interface InPlaceRouter {
	navigate(options: { href: string }): unknown;
	preloadRoute(options: { href: string }): unknown;
	subscribe(event: "onResolved", listener: () => void): () => void;
	state: {
		location: { href: string };
		resolvedLocation?: { href: string };
	};
}

let bound: InPlaceRouter | undefined;
let unbind: (() => void) | undefined;
const changes = createStore(undefined, {
	source: (store) => {
		const hearWindow = () => {
			if (!bound) store.emit();
		};
		addEventListener("popstate", hearWindow);
		addEventListener("hashchange", hearWindow);
		return () => {
			removeEventListener("popstate", hearWindow);
			removeEventListener("hashchange", hearWindow);
		};
	},
});

const INTENT_DELAY = 50;
let intent: ReturnType<typeof setTimeout> | undefined;
let listening = false;

function wantsRoute(event: Event): void {
	clearTimeout(intent);
	intent = undefined;
	const link =
		event.target instanceof Element ? event.target.closest("a[href]") : null;
	const href = link?.getAttribute("href");
	if (!href || !isRoute(href) || href === drawn()) return;
	intent = setTimeout(() => {
		intent = undefined;
		bound?.preloadRoute({ href });
	}, INTENT_DELAY);
}

export function bindRouter(router: InPlaceRouter): void {
	bound = router;
	if (!listening) {
		listening = true;
		document.addEventListener("pointerover", wantsRoute);
		document.addEventListener("focusin", wantsRoute);
	}
	unbind?.();
	unbind = router.subscribe("onResolved", changes.emit);
	changes.emit();
}

const unheard = () => NOOP;

export const ListedRoute = createContext<string | undefined>(undefined);

function drawn(): string {
	if (bound) return (bound.state.resolvedLocation ?? bound.state.location).href;
	return location.pathname + location.search + location.hash;
}

export function useRoute(): string {
	const listed = use(ListedRoute);
	const own = useSyncExternalStore(
		listed === undefined ? changes.subscribe : unheard,
		drawn,
		() => "/",
	);
	return listed ?? own;
}

export function isRoute(href: string): boolean {
	return /^\/(?!\/)/.test(href);
}

export async function navigate(route: string): Promise<void> {
	if (bound && isRoute(route)) await bound.navigate({ href: route });
	else location.assign(route);
}

export function follow(event: MouseEvent<HTMLAnchorElement>): void {
	if (!bound || event.defaultPrevented) return;
	if (event.button !== 0) return;
	if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
	const href = event.currentTarget.getAttribute("href");
	if (href === null || !isRoute(href)) return;
	event.preventDefault();
	navigate(href);
}
