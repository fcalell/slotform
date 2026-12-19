import Providers from "virtual:slotform-providers";
import { parts, previewGlobals } from "virtual:slotform-screens";
import type { Preview } from "@storybook/react-vite";
import { HttpNetworkFrame, WebSocketNetworkFrame } from "msw/experimental";
import { mswLoader } from "msw-storybook-addon/csf3";
import { applyGlobals, globalTypes, initialGlobals } from "./globals.ts";

const answered = parts.flatMap((part) => part.answers ?? []);

const observers = parts.flatMap((part) =>
	part.Observer ? [part.Observer] : [],
);

function mustBeMocked(url: string): boolean {
	const target = new URL(url);
	if (target.origin !== location.origin) return true;
	return answered.some(
		(prefix) =>
			target.pathname === prefix || target.pathname.startsWith(`${prefix}/`),
	);
}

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
			if (url !== null && !mustBeMocked(url)) return;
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
					{observers.map((Observer, index) => (
						<Observer key={String(index)} />
					))}
					<Story />
				</Providers>
			);
		},
	],
};

export default preview;
