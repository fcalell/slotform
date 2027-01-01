import { createContext } from "react";
import type { Destination } from "./links.ts";

export type PaneTarget = Destination | { onAct: () => void };
export const InPanes = createContext(false);

export const Neighbours = createContext<{
	beside: boolean | "responsive";
	hidden: boolean;
	leaf?: boolean;
	exit?: Destination;
}>({ beside: false, hidden: false });
