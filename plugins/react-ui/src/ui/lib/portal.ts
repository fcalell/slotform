import { createContext } from "react";
import { NOOP } from "./noop.ts";

export const PortalContainer = createContext<HTMLElement | null | undefined>(
	undefined,
);

export const PortalRegion =
	createContext<(node: HTMLElement | null) => void>(NOOP);
