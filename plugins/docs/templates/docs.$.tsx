import { docs } from "__DOCS__/collection.ts";
import { navigation, pages } from "__DOCS__/data/catalog.ts";
import { createFileRoute, notFound } from "@tanstack/react-router";
import type { Node } from "fumadocs-core/page-tree";
import { lazy, Suspense, use, useState } from "react";

const client = docs.client();
const Search = lazy(async () => ({
	default: (await import("./-docs-search.tsx")).Search,
}));

export const Route = createFileRoute("/docs/$")({
	codeSplitGroupings: [["loader", "component"]],
	staticData: import.meta.env.SSR
		? { staticPaths: pages.map((page) => page.url) }
		: undefined,
	loader: async ({ location }) => {
		const pathname = decodeURI(location.pathname);
		const page = pages.find((entry) => entry.url === pathname);
		if (!page) throw notFound();
		const doc = client.getPage(page.path);
		if (!doc) throw new Error(`Missing article: ${page.path}`);
		await doc.preload();
		return page;
	},
	head: ({ loaderData }) => ({
		meta: [
			{ title: loaderData?.title },
			{ name: "description", content: loaderData?.description },
		],
	}),
	component: Article,
});

function NavigationItem({ node }: { node: Node }) {
	if (node.type === "separator") return <li>{node.name ?? <hr />}</li>;
	if (node.type === "page")
		return (
			<li>
				<a href={node.url}>{node.name}</a>
			</li>
		);
	const label = node.index ? (
		<a href={node.index.url}>{node.name}</a>
	) : (
		node.name
	);
	const items = node.children.map((child) => (
		<NavigationItem key={child.$id} node={child} />
	));
	return (
		<li>
			{label}
			<ul>{items}</ul>
		</li>
	);
}

function Article() {
	const page = Route.useLoaderData();
	const [searching, setSearching] = useState(false);
	const doc = client.getPage(page.path);
	if (!doc) throw notFound();
	const { body: Body, toc } = use(doc.load());
	const items = navigation.map((node) => (
		<NavigationItem key={node.$id} node={node} />
	));
	const sections = toc.map((item) => (
		<li key={item.url}>
			<a href={item.url}>{item.title}</a>
		</li>
	));
	return (
		<main>
			<button
				type="button"
				aria-expanded={searching}
				onClick={() => setSearching(!searching)}
			>
				Search
			</button>
			<Suspense fallback={<p>Loading search…</p>}>
				{searching && <Search />}
			</Suspense>
			<nav aria-label="Documentation">
				<ul>{items}</ul>
			</nav>
			<h1>{page.title}</h1>
			{sections.length > 0 && (
				<nav aria-label="On this page">
					<ul>{sections}</ul>
				</nav>
			)}
			<article>
				<Body />
			</article>
		</main>
	);
}
