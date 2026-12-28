import {
	bindRouter,
	fixtures,
	handlers,
	parts,
	plays,
	pluginFixtures,
	routeTree,
	useRouterContext,
} from "virtual:slotform-screens";
import type { StoryObj } from "@storybook/react-vite";
import {
	createMemoryHistory,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import { HttpNetworkFrame, WebSocketNetworkFrame } from "msw/experimental";
import { useState } from "react";
import type { ScreenState } from "./answers.ts";
import type { StoryHost } from "./host.ts";
import { paramsFor, routeUrl, withSearch } from "./route.ts";
import { setStory } from "./story.ts";

type Story = { state: ScreenState; params: Record<string, string> };

const searchOverride = (
	import.meta as { env?: Record<string, string | undefined> }
).env?.SLOTFORM_SCREENS_SEARCH;

const answered = parts.flatMap((part) => part.answers ?? []);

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

let starting: ReturnType<typeof startWorker> | undefined;

function routerAt(routeId: string) {
	const probe = createRouter({
		routeTree,
		history: createMemoryHistory(),
		context: undefined as never,
	});
	const route = (
		probe.routesById as Record<string, { fullPath: string } | undefined>
	)[routeId];
	if (!route) throw new Error(`the route tree holds no route ${routeId}`);
	const url = withSearch(
		routeUrl(routeId, route.fullPath, fixtures?.params ?? {}),
		searchOverride ?? fixtures?.search,
	);
	const router = createRouter({
		routeTree,
		history: createMemoryHistory({ initialEntries: [url] }),
		context: undefined as never,
	});
	bindRouter(router);
	return router;
}

function Screen({ routeId, story }: { routeId: string; story: Story }) {
	const [router] = useState(() => {
		setStory({ channels: fixtures?.channels, ...story });
		return routerAt(routeId);
	});
	return <RouterProvider router={router} context={useRouterContext()} />;
}

export function screenStory(
	routeId: string,
	state: ScreenState,
	globals: Record<string, string> = {},
): StoryObj {
	const play = plays?.[routeId]?.[state];
	const story = {
		state,
		params: paramsFor(routeId, fixtures?.params ?? {}),
	};
	const storyHandlers = [
		...handlers,
		...parts.flatMap(
			(part) =>
				part.handlers?.({
					...story,
					procedures: fixtures?.procedures,
					plugins: pluginFixtures,
				}) ?? [],
		),
	];
	return {
		globals,
		parameters: { layout: "fullscreen" },
		loaders: [
			async () => {
				starting ??= startWorker();
				const worker = await starting;
				worker.resetHandlers();
				worker.use(...storyHandlers);
			},
		],
		render: () => <Screen routeId={routeId} story={story} />,
		...(play && {
			play: ({ canvasElement, loaded }) => {
				const host = loaded.host as StoryHost | undefined;
				if (!host)
					throw new Error(
						`the play on ${routeId} drives the runner's browser: run it with \`slotform screens test\``,
					);
				return play({ canvasElement, host });
			},
		}),
	};
}
