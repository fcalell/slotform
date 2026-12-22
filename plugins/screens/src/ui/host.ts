import { commands, page } from "@vitest/browser/context";

declare module "vitest/internal/browser" {
	interface BrowserCommands {
		press(x: number, y: number): Promise<void>;
		key(name: string): Promise<void>;
		rest(): Promise<void>;
		ax(): Promise<AxNode[]>;
		prefer(preferences: StoryMedia): Promise<void>;
	}
}

/** One node of Chromium's accessibility tree as assistive technology reads it: its role, name, description, value and states (`disabled`, `focused`, `busy`, `invalid`, `expanded`, `checked`, `required`, …), and its depth among the nodes it exposes. */
export interface AxNode {
	role: string;
	name: string;
	description: string;
	value: string;
	states: Record<string, string | number | boolean>;
	depth: number;
}

/** The user preferences a story can turn on in the runner, beside the color scheme its mode sets: forced colors (a high contrast theme) and motion at full. A story asks for them through `host.media`. */
export interface StoryMedia {
	/** The system forces its own palette, as Windows high contrast does. */
	forcedColors?: boolean;
	/** Motion is left at full; the runner otherwise asks for reduced motion. */
	fullMotion?: boolean;
}

/** What a story's play drives in the story runner's Chromium, handed to it as `loaded.host`: the accessibility tree as assistive technology reads it, a real key press that moves focus as a person's would, the viewport's size, changed in the middle of an interaction, and the user preferences the page is emulated with. */
export interface StoryHost {
	/** The exposed nodes of the story's accessibility tree, in document order. */
	ax(): Promise<AxNode[]>;
	/** Presses one key (`Tab`, `Enter`, `Escape`, an arrow, or one character) through the browser's input, not a synthetic event. */
	key(name: string): Promise<void>;
	/** Resizes the viewport to this width, keeping its height; resolves once the page has drawn at it. */
	width(px: number): Promise<void>;
	/** Resizes the viewport to this width and height: a short landscape, or a turn of the device that swaps them; resolves once the page has drawn at it. The runner gives the next story its own size back. */
	size(width: number, height: number): Promise<void>;
	/** Emulates these user preferences (forced colors, motion at full) for the rest of the story, its shot included; the next story starts from the runner's defaults, reduced motion and no forced colors, and an empty object returns to them. */
	media(preferences: StoryMedia): Promise<void>;
}

const SETTLE_FRAMES = 2;
const RESIZE_FRAMES = 60;

const frame = () =>
	new Promise<void>((done) => requestAnimationFrame(() => done()));

async function resize(width: number, height: number): Promise<void> {
	await page.viewport(width, height);
	for (
		let waited = 0;
		window.innerWidth !== width || window.innerHeight !== height;
		waited++
	) {
		if (waited === RESIZE_FRAMES)
			throw new Error(`The viewport never reached ${width}x${height}`);
		await frame();
	}
	for (let settled = 0; settled < SETTLE_FRAMES; settled++) await frame();
}

export const storyHost: StoryHost = {
	ax: () => commands.ax(),
	key: (name) => commands.key(name),
	width: (px) => resize(px, window.innerHeight),
	size: resize,
	media: (preferences) => commands.prefer(preferences),
};
