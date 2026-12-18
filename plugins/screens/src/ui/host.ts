import { commands, page } from "@vitest/browser/context";
import type { AxNode } from "../node/tab.ts";

declare module "vitest/internal/browser" {
	interface BrowserCommands {
		press(x: number, y: number): Promise<void>;
		key(name: string): Promise<void>;
		rest(): Promise<void>;
		ax(): Promise<AxNode[]>;
	}
}

export type { AxNode };

/** What a story's play drives in the story runner's Chromium, handed to it as `loaded.host`: the accessibility tree as assistive technology reads it, a real key press that moves focus as a person's would, and the viewport's width, changed in the middle of an interaction. */
export interface StoryHost {
	/** The exposed nodes of the story's accessibility tree, in document order. */
	ax(): Promise<AxNode[]>;
	/** Presses one key (`Tab`, `Enter`, `Escape`, an arrow, or one character) through the browser's input, not a synthetic event. */
	key(name: string): Promise<void>;
	/** Resizes the viewport to this width, keeping its height. */
	width(px: number): Promise<void>;
	/** Resizes the viewport to this width and height: a short landscape, or a turn of the device that swaps them. The runner gives the next story its own size back. */
	size(width: number, height: number): Promise<void>;
}

export const storyHost: StoryHost = {
	ax: () => commands.ax(),
	key: (name) => commands.key(name),
	width: (px) => page.viewport(px, window.innerHeight),
	size: (width, height) => page.viewport(width, height),
};
