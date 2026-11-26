import { settle } from "@slotform/screens/settle";
import type { Preview } from "@storybook/react-vite";
import { inject } from "vitest";
import { page } from "vitest/browser";
import { sceneIdParts } from "../src/roster/class-sets.ts";

// Each scene of a roster story shot at each width the run gives: docs/architecture/ui-core/showcase.md, "The roster run".

declare module "vitest" {
	interface ProvidedContext {
		// The widths each story is shot at.
		storyWidths: number[];
		// The absolute directory the shots go to.
		storyShots: string;
	}
}

// A scene's file name: its class set and mode, the story being its folder.
function shotName(cell: string): string {
	const { classSet, mode } = sceneIdParts(cell);
	return `${classSet}-${mode}`.replace(/[^\w.-]+/g, "-");
}

// How much taller the viewport is made to tell a scene that follows it.
const TRACK_PX = 40;

// The story's scenes at `width`, split by whether their height follows the
// viewport's (a stage that is `h-dvh`): measured at `height` and a little
// taller, the viewport left at `height`.
async function scenesAt(width: number, height: number) {
	const heightOf = (scene: HTMLElement) => scene.getBoundingClientRect().height;
	await page.viewport(width, height + TRACK_PX);
	await settle(false);
	// Read once the width has settled: a width of the other density remounts
	// the story with that density's scenes.
	const scenes = [...document.querySelectorAll<HTMLElement>("[data-cell]")];
	const taller = scenes.map(heightOf);
	await page.viewport(width, height);
	await settle(false);
	const tracks = scenes.map((scene, at) => taller[at] !== heightOf(scene));
	return {
		tracking: scenes.filter((_, at) => tracks[at]),
		fixed: scenes.filter((_, at) => !tracks[at]),
	};
}

const preview: Preview = {
	// No density pin: each width draws the set its root's rules give it there.
	initialGlobals: { density: undefined },
	afterEach: async ({ id }) => {
		const { innerWidth, innerHeight } = window;
		await settle(true);
		const shoot = (scene: HTMLElement, width: number) =>
			page.screenshot({
				element: scene,
				path: `${inject("storyShots")}/${id}/${shotName(scene.dataset.cell ?? "")}-${width}.png`,
			});
		try {
			for (const width of inject("storyWidths")) {
				const scenes = await scenesAt(width, innerHeight);
				// A scene holding a viewport-tall stage is shot first, at the run's height
				// before any other scene grows the viewport,
				// its stage whole and the scene's label above it cut.
				for (const scene of scenes.tracking) {
					scene.scrollIntoView({ block: "end" });
					await shoot(scene, width);
				}
				// Any other scene whole: one taller than the viewport grows it.
				let height = innerHeight;
				for (const scene of scenes.fixed) {
					const tall = Math.ceil(scene.getBoundingClientRect().height);
					if (tall > height) {
						height = tall;
						await page.viewport(width, height);
						await settle(false);
					}
					scene.scrollIntoView({ block: "start" });
					await shoot(scene, width);
				}
			}
		} finally {
			await page.viewport(innerWidth, innerHeight);
		}
	},
};

export default preview;
