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
import { useState } from "react";
import type { ScreenState } from "./answers.ts";
import { setStory } from "./channels.ts";
import type { StoryHost } from "./host.ts";
import { paramsFor, routeUrl, withSearch } from "./route.ts";

type Story = { state: ScreenState; params: Record<string, string> };

const searchOverride = (
	import.meta as { env?: Record<string, string | undefined> }
).env?.SLOTFORM_SCREENS_SEARCH;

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
	return {
		globals,
		parameters: {
			layout: "fullscreen",
			msw: {
				handlers: [
					...handlers,
					...parts.flatMap(
						(part) =>
							part.handlers?.({
								...story,
								procedures: fixtures?.procedures,
								plugins: pluginFixtures,
							}) ?? [],
					),
				],
			},
		},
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
