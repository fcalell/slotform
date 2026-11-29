import type { State } from "@slotform/ui-core/roster";
import type { ReactNode } from "react";

export type Examples = Record<string, Partial<Record<State, () => ReactNode>>>;
