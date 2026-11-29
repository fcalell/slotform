import { createContext } from "react";
import type { LinkAct } from "../descriptors.ts";

export const ShellHome = createContext<LinkAct | undefined>(undefined);
