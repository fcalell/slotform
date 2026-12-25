import type { ButtonAct } from "@slotform/ui-core/roster/button";
import { PRESS_WASH } from "@slotform/ui-core/roster/shared";
import { type ComponentProps, createContext } from "react";
import type { Closed } from "../../../lib/closed.ts";

export const InlineAction = createContext(false);

export type Handed = Omit<ComponentProps<"button">, keyof Closed | "children">;

export const BOX =
	"relative inline-flex items-center justify-center max-w-full min-w-0";
export const LABEL = "truncate";

interface Look {
	press: string;
	blocked: string;
	label: string;
	pending: string;
}

const LINED: Look = {
	press: PRESS_WASH,
	blocked: "aria-disabled:text-ink-disabled",
	label: "text-ink-disabled",
	pending: "",
};

export const LOOK: Record<ButtonAct, Look> = {
	primary: {
		press: "hover:bg-act-accent-hover active:bg-act-accent-press",
		blocked: "aria-disabled:bg-fill-disabled aria-disabled:text-ink-meta",
		label: "text-ink-meta",
		pending: "bg-act-accent-pending",
	},
	danger: {
		press: "hover:bg-act-danger-hover active:bg-act-danger-press",
		blocked: "aria-disabled:bg-fill-disabled aria-disabled:text-ink-meta",
		label: "text-ink-meta",
		pending: "bg-act-danger-pending",
	},
	secondary: LINED,
	destructive: LINED,
	quiet: LINED,
};

export const FADE_OUT = "opacity-0 animate-act-out";
export const FADE_IN = "animate-act-in";
