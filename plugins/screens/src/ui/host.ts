import { commands, page } from "@vitest/browser/context";
import type { AxNode, StoryMedia } from "../node/tab.ts";

declare module "vitest/internal/browser" {
	interface BrowserCommands {
		press(x: number, y: number): Promise<void>;
		key(name: string): Promise<void>;
		rest(): Promise<void>;
		ax(): Promise<AxNode[]>;
		prefer(preferences: StoryMedia): Promise<void>;
	}
}

export type { AxNode, StoryMedia };

/** What a story's play drives in the story runner's Chromium, handed to it as `loaded.host`: the accessibility tree as assistive technology reads it, a real key press that moves focus as a person's would, the viewport's size, changed in the middle of an interaction, and the user preferences the page is emulated with. */
export interface StoryHost {
	/** The exposed nodes of the story's accessibility tree, in document order. */
	ax(): Promise<AxNode[]>;
	/** Presses one key (`Tab`, `Enter`, `Escape`, an arrow, or one character) through the browser's input, not a synthetic event. */
	key(name: string): Promise<void>;
	/** Resizes the viewport to this width, keeping its height. */
	width(px: number): Promise<void>;
	/** Resizes the viewport to this width and height: a short landscape, or a turn of the device that swaps them. The runner gives the next story its own size back. */
	size(width: number, height: number): Promise<void>;
	/** Emulates these user preferences (forced colors, motion at full) for the rest of the story, its shot included; the next story starts from the runner's defaults, reduced motion and no forced colors, and an empty object returns to them. */
	media(preferences: StoryMedia): Promise<void>;
}

export const storyHost: StoryHost = {
	ax: () => commands.ax(),
	key: (name) => commands.key(name),
	width: (px) => page.viewport(px, window.innerHeight),
	size: (width, height) => page.viewport(width, height),
	media: (preferences) => commands.prefer(preferences),
};
