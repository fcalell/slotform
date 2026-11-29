import { SCHEMA } from "virtual:slotform-schema";
import {
	bindRouter,
	fixtures,
	handlers,
	pluginFixtures,
	prefixes,
	routeTree,
	rpcPrefix,
} from "virtual:slotform-screens";
import { useQueryClient } from "@slotform/query/tanstack-query";
import type { StoryObj } from "@storybook/react-vite";
import {
	createMemoryHistory,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import { useState } from "react";
import { fixtureHandlers, type ScreenState } from "./answer.ts";
import { setStory } from "./channels.ts";
import { paramsFor, routeUrl, withSearch } from "./route.ts";

type Story = { state: ScreenState; params: Record<string, string> };

const standIn = { queryClient: undefined as never };

const searchOverride = (
	import.meta as { env?: Record<string, string | undefined> }
).env?.SLOTFORM_SCREENS_SEARCH;

function routerAt(routeId: string) {
	const probe = createRouter({
		routeTree,
		history: createMemoryHistory(),
		context: standIn,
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
		context: standIn,
	});
	bindRouter(router);
	return router;
}

function Screen({ routeId, story }: { routeId: string; story: Story }) {
	const [router] = useState(() => {
		setStory({ channels: fixtures?.channels, ...story });
		return routerAt(routeId);
	});
	const queryClient = useQueryClient();
	return <RouterProvider router={router} context={{ queryClient }} />;
}

export function screenStory(
	routeId: string,
	state: ScreenState,
	globals: Record<string, string> = {},
): StoryObj {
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
					...fixtureHandlers(
						prefixes,
						rpcPrefix,
						fixtures?.procedures,
						pluginFixtures,
						story,
						SCHEMA,
					),
				],
			},
		},
		render: () => <Screen routeId={routeId} story={story} />,
	};
}
