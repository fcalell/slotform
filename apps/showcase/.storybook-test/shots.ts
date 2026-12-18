import { unpinGlobal } from "@slotform/screens/globals";
import { storyHost } from "@slotform/screens/host";
import { settle } from "@slotform/screens/settle";
import type { Preview } from "@storybook/react-vite";
import { userEvent } from "storybook/test";
import { inject } from "vitest";
import { page } from "vitest/browser";
import { previewGlobals } from "../stories/globals.ts";

declare module "vitest" {
	interface ProvidedContext {
		storyWidth: number;
		storyShots: string;
	}
}

const byViewport = previewGlobals.flatMap((g) =>
	g.byViewport && "attribute" in g.apply
		? [{ name: g.name, attribute: g.apply.attribute }]
		: [],
);
const logged: string[] = [];
const error = console.error;

const preview: Preview = {
	loaders: [() => ({ host: storyHost })],
	beforeEach: async () => {
		await page.viewport(inject("storyWidth"), window.innerHeight);
		for (const pin of byViewport) {
			unpinGlobal(pin.name);
			document.documentElement.removeAttribute(pin.attribute);
		}
		logged.length = 0;
		console.error = (...args: unknown[]) => {
			logged.push(args.map(String).join(" "));
			error(...args);
		};
	},
	afterEach: async ({ canvasElement, parameters }) => {
		const { innerWidth, innerHeight } = window;
		const shots = inject("storyShots");
		try {
			await settle(true);
			const height = Math.ceil(canvasElement.getBoundingClientRect().height);
			if (height > innerHeight) {
				await page.viewport(innerWidth, height);
				await settle(false);
			}
			if (shots)
				await page.screenshot({
					...(parameters.page ? {} : { element: canvasElement }),
					path: `${shots}/${String(parameters.shot)}-${inject("storyWidth")}.png`,
				});
		} finally {
			await userEvent.keyboard("{Escape}");
			await settle(false);
			console.error = error;
			await page.viewport(innerWidth, innerHeight);
		}
		if (logged.length > 0) throw new Error(logged.join("\n"));
	},
};

export default preview;
