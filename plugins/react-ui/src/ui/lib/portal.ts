import { createContext } from "react";

export const PortalContainer = createContext<HTMLElement | null | undefined>(
	undefined,
);
