import { grow, settle } from "@slotform/screens/settle";
import type { Preview } from "@storybook/react-vite";
import { inject } from "vitest";
import { page } from "vitest/browser";

// Each roster story shot at each width the run gives: docs/architecture/ui-core/showcase.md, "The roster run".

declare module "vitest" {
	interface ProvidedContext {
		// The widths each story is shot at.
		storyWidths: number[];
		// The absolute directory the shots go to.
		storyShots: string;
	}
}

const preview: Preview = {
	// No density pin: each width draws the set its root's rules give it there.
	initialGlobals: { density: undefined },
	afterEach: async ({ id }) => {
		const { innerWidth, innerHeight } = window;
		await settle(true);
		try {
			for (const width of inject("storyWidths")) {
				await page.viewport(width, innerHeight);
				await settle(false);
				// The whole story: every form it draws, not the viewport.
				await grow(width);
				await page.screenshot({
					path: `${inject("storyShots")}/${id}-${width}.png`,
				});
			}
		} finally {
			await page.viewport(innerWidth, innerHeight);
		}
	},
};

export default preview;
