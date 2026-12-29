import { createStore } from "@slotform/ui-core/store";
import { renderElement } from "@ui-sdk/react/primitive";
import {
	createContext,
	type MouseEvent,
	use,
	useSyncExternalStore,
} from "react";
import { type Anchor, RouteLink } from "./links.ts";
import { NOOP } from "./noop.ts";

interface InPlaceRouter {
	navigate(options: { href: string }): unknown;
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

export function bindRouter(router: InPlaceRouter): void {
	bound = router;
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
		() => bound?.state.location.href ?? "/",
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

function openBound(event: MouseEvent<HTMLAnchorElement>): void {
	if (event.defaultPrevented || event.button !== 0) return;
	if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
	const anchor = event.currentTarget;
	if (anchor.target && anchor.target !== "_self") return;
	const href = anchor.getAttribute("href");
	if (!href || !isRoute(href)) return;
	event.preventDefault();
	void navigate(href);
}

/** Wrap one anchor to follow internal routes in place and preload them on intent in a routed app. */
export function Follow({ children }: { children: Anchor }) {
	const link = use(RouteLink);
	const { href, download, target } = children.props;
	if (
		!href ||
		!isRoute(href) ||
		(download !== undefined && download !== false) ||
		(target && target !== "_self")
	)
		return children;
	if (link) return link(children, href);
	return bound
		? renderElement("a", { onClick: openBound }, children)
		: children;
}
