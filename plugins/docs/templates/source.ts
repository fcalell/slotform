import { visit } from "fumadocs-core/page-tree";
import { createFromSource } from "fumadocs-core/search/server";
import { loader } from "fumadocs-core/source";
import { docs } from "./collection.ts";

const source = loader(docs.toFumadocsSource(), { baseUrl: "/docs" });
const articles = source.getPages();
if (!articles.some((page) => page.url === "/docs"))
	throw new Error("Add an index.md or index.mdx in __CONTENT__ for /docs/.");

const siteUrl = (url: string) => `${url}/`;
const urls = new Set(articles.map(({ url }) => url));
export const pages = articles.map(({ url, path, data }) => ({
	url: decodeURIComponent(siteUrl(url)),
	path,
	title: data.title,
	description: data.description,
}));
export const navigation = visit(source.getPageTree(), (node) => {
	if (node.type === "page" && urls.has(node.url)) node.url = siteUrl(node.url);
}).children;

export const search = await createFromSource(source, {
	buildIndex: async (page) => ({
		id: page.path,
		url: siteUrl(page.url),
		title: page.data.title,
		description: page.data.description,
		structuredData: await page.data.structuredData(),
	}),
}).export();
