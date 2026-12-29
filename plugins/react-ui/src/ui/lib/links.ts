import {
	type ComponentPropsWithRef,
	createContext,
	type ReactElement,
} from "react";

export type Anchor = ReactElement<ComponentPropsWithRef<"a">>;

export const RouteLink = createContext<
	((anchor: Anchor, href: string) => ReactElement) | undefined
>(undefined);
