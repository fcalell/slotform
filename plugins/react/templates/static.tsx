import {
	createRequestHandler,
	getSsrStatus,
	RouterServer,
} from "@tanstack/react-router/ssr/server";
import { prerender } from "react-dom/static";
import { createAppRouter, lang, Page } from "./entry.tsx";

export const routes = Object.values(createAppRouter().routesByPath).map(
	(route) => ({
		id: route.id,
		path: route.fullPath,
		paths: route.options.staticData?.staticPaths,
	}),
);

export async function render(url: string, routeId: string) {
	const handle = createRequestHandler({
		createRouter: createAppRouter,
		request: new Request(url),
	});
	const scripts: string[] = [];
	const response = await handle(async ({ router }) => {
		const status = getSsrStatus(router);
		const match = router.state.matches.at(-1);
		for (const part of router.state.matches) {
			if (part.error)
				throw new Error(`Failed to load ${url}`, { cause: part.error });
			if (part.ssr === false || part.ssr === "data-only")
				throw new Error(
					`Static page ${url} requires rendering for route ${part.routeId}.`,
				);
		}
		if (status !== 200 || match?.routeId !== routeId)
			throw new Error(
				`${url} does not render ${routeId} (matched ${match?.routeId}, status ${status})`,
			);
		const { prelude } = await prerender(
			<html lang={lang}>
				<head />
				<body>
					<div id="app">
						<Page router={router} Router={RouterServer} />
					</div>
				</body>
			</html>,
			{
				progressiveChunkSize: Number.POSITIVE_INFINITY,
				onError(error) {
					throw error;
				},
			},
		);
		const ssr = router.serverSsr;
		ssr?.setRenderFinished();
		const tags = ssr?.takeInitialHydrationScriptTags();
		let settled = false;
		ssr?.onCleanup((complete) => {
			settled = complete;
		});
		ssr?.cleanup();
		if (!tags || !settled)
			throw new Error(
				`Unfinished loader data for ${url}. Await all data before returning from a static loader.`,
			);
		for (const tag of tags.before) {
			if (tag.children) scripts.push(tag.children);
		}
		return new Response(prelude);
	});
	if (!response.ok)
		throw new Error(
			`Cannot prerender ${url}: HTTP ${response.status} ${response.headers.get("location") ?? response.statusText}`,
		);
	return { html: await response.text(), scripts };
}
