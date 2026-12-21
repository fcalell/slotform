import type { State } from "@slotform/ui-core/roster";
import type { StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";

type Draw = () => ReactNode;

interface Played {
	render: Draw;
	play: NonNullable<StoryObj["play"]>;
}

export type Examples = Record<string, Partial<Record<State, Draw | Played>>>;

export const LATER_MS = 1500;
