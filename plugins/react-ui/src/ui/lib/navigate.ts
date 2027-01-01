import { createActs } from "@slotform/ui-core/react/acts";
import { renderElement } from "@ui-sdk/react/primitive";
import {
	createContext,
	createElement,
	type ReactNode,
	use,
	useSyncExternalStore,
} from "react";
import { type Anchor, follow, type Intent, Routing } from "./links.ts";
import { NOOP } from "./noop.ts";
import { dismiss, toast } from "./toast.ts";

const unheard = () => NOOP;
const root = () => "/";
const current = () => location.pathname + location.search + location.hash;
function subscribe(listener: () => void) {
	addEventListener("popstate", listener);
	addEventListener("hashchange", listener);
	return () => {
		removeEventListener("popstate", listener);
		removeEventListener("hashchange", listener);
	};
}

/** Override the displayed address inside a preview. */
export const ListedRoute = createContext<string | undefined>(undefined);

/** Read the nearest router's resolved address, or the document address outside a router. */
export function useRoute(): string {
	const listed = use(ListedRoute);
	const router = use(Routing);
	const own = useSyncExternalStore(
		listed === undefined ? (router?.subscribe ?? subscribe) : unheard,
		router?.read ?? current,
		router?.read ?? root,
	);
	return listed ?? own;
}

/** Whether an address is a root-relative route. */
export function isRoute(href: string): boolean {
	return /^\/(?![/\\])/.test(href);
}

async function visit(href: string): Promise<void> {
	location.assign(href);
}

/** Get the nearest router's navigator to pass to an imperative caller. */
export function useNavigate(): (href: string) => Promise<void> {
	return use(Routing)?.navigate ?? visit;
}

/** Wrap one anchor to follow internal routes in place and preload them on intent in a routed app. */
export function Follow({ children, onFollow }: { children: Anchor } & Intent) {
	const router = use(Routing);
	const { href, download, target } = children.props;
	if (
		!router ||
		!href ||
		!isRoute(href) ||
		(download !== undefined && download !== false) ||
		(target && target !== "_self")
	)
		return children;
	return router.link(children, { href, onFollow });
}

/** Delegate an embedded view's internal links to its host without installing a router. */
export function RouteProvider({
	children,
	open,
	href = "/",
}: {
	children?: ReactNode;
	/** Open an internal address through the surrounding host. */
	open: (href: string) => unknown;
	/** The address displayed by the embedded view. */
	href?: string;
}) {
	const navigate = async (target: string) => {
		if (isRoute(target)) await open(target);
		else location.assign(target);
	};
	return createElement(
		Routing,
		{
			value: {
				navigate,
				subscribe: unheard,
				read: () => href,
				useAct: createActs({ toast, dismiss, open: navigate }).useAct,
				link: (anchor, { href, onFollow }) =>
					renderElement(
						"a",
						{ onClick: follow(onFollow ?? (() => open(href))) },
						anchor,
					),
			},
		},
		children,
	);
}
