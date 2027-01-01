import type { createActs } from "@slotform/ui-core/react/acts";
import {
	type ComponentPropsWithRef,
	createContext,
	type MouseEvent,
	type ReactElement,
} from "react";

export type Anchor = ReactElement<ComponentPropsWithRef<"a">>;

export interface Intent {
	/** Handles an unmodified same-tab visit instead of the default router transition. */
	onFollow?: () => void;
}

export type Destination = { href: string } & Intent;

export const Routing = createContext<
	| {
			useAct: ReturnType<typeof createActs>["useAct"];
			subscribe: (listener: () => void) => () => void;
			read: () => string;
			navigate: (href: string) => Promise<void>;
			link: (anchor: Anchor, destination: Destination) => ReactElement;
	  }
	| undefined
>(undefined);

export function follow(onFollow: () => void) {
	return (event: MouseEvent<HTMLAnchorElement>) => {
		if (
			event.defaultPrevented ||
			event.button !== 0 ||
			event.metaKey ||
			event.ctrlKey ||
			event.shiftKey ||
			event.altKey
		)
			return;
		event.preventDefault();
		onFollow();
	};
}
