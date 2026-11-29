import Providers from "virtual:slotform-providers";
import { prefixes, previewGlobals } from "virtual:slotform-screens";
import type { Preview } from "@storybook/react-vite";
import { HttpNetworkFrame, WebSocketNetworkFrame } from "msw/experimental";
import { mswLoader } from "msw-storybook-addon/csf3";
import { mustBeMocked } from "./answer.ts";
import { RememberClient } from "./client.tsx";
import { applyGlobals, globalTypes, initialGlobals } from "./globals.ts";

function frameUrl(frame: unknown): string | null {
	if (frame instanceof HttpNetworkFrame) return frame.data.request.url;
	if (frame instanceof WebSocketNetworkFrame)
		return frame.data.connection.client.url.href;
	return null;
}

async function startWorker() {
	const { setupWorker } = await import("msw/browser");
	const worker = setupWorker();
	await worker.start({
		quiet: true,
		serviceWorker: { url: "/mockServiceWorker.js" },
		async onUnhandledFrame({ frame, defaults }) {
			const url = frameUrl(frame);
			if (url !== null && !mustBeMocked(url, location.origin, prefixes)) return;
			await defaults.error();
			throw new Error(`Unanswered call: ${url ?? frame.protocol}`);
		},
	});
	return worker;
}

const preview: Preview = {
	initialGlobals: initialGlobals(previewGlobals),
	globalTypes: globalTypes(previewGlobals),
	loaders: [mswLoader(startWorker)],
	decorators: [
		(Story, context) => {
			applyGlobals(document.documentElement, previewGlobals, context.globals);
			return (
				<Providers key={context.id}>
					<RememberClient />
					<Story />
				</Providers>
			);
		},
	],
};

export default preview;
