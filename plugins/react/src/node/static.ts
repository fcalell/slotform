import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Plugin } from "vite";
import { z } from "zod";

const routesSchema = z.array(
	z.object({
		id: z.string(),
		path: z.string(),
		paths: z.array(z.string()).optional(),
	}),
);
const pageSchema = z.object({
	html: z.string(),
	scripts: z.array(z.string()).min(1),
});

function pagesFor(routes: z.infer<typeof routesSchema>, origin: URL) {
	const pages = new Map<string, { url: URL; id: string }>();
	for (const { id, path, paths } of routes) {
		const dynamic = path.includes("$");
		if (dynamic && !paths?.length)
			throw new Error(
				`Route ${id} needs concrete URLs in staticData.staticPaths.`,
			);
		if (!dynamic && paths)
			throw new Error(
				`Route ${id} has no parameters. Remove staticData.staticPaths.`,
			);
		for (const value of paths ?? [path]) {
			const directory = value.replace(/\/$/, "").slice(1);
			if (
				!value.startsWith("/") ||
				value.includes("//") ||
				/[?#%\\$\p{Cc}]/u.test(value) ||
				(directory !== "" &&
					directory
						.split("/")
						.some((part) => !part || part === "." || part === ".."))
			)
				throw new Error(
					`Invalid static path ${JSON.stringify(value)} on ${id}. Use an absolute, unencoded pathname.`,
				);
			const url = new URL(directory ? `/${directory}/` : "/", origin);
			if (pages.has(directory))
				throw new Error(`Duplicate static path: ${url.pathname}`);
			pages.set(directory, { url, id });
		}
	}
	return pages;
}

async function generateSite(out: string, entry: string, origin: URL) {
	const renderer = z
		.object({
			routes: routesSchema,
			render: z.function({
				input: [z.string(), z.string()],
				output: z.promise(pageSchema),
			}),
		})
		.parse(await import(pathToFileURL(entry).href));
	const pages = pagesFor(renderer.routes, origin);
	if (!pages.size)
		throw new Error("Static rendering needs at least one page route.");
	const index = join(out, "index.html");
	const shell = await readFile(index, "utf8");
	const mount = '<div id="app"></div>';
	if (!shell.includes(mount) || !shell.includes("</head>"))
		throw new Error(
			"Static rendering needs a head and an empty #app in the HTML shell.",
		);
	const urls: string[] = [];
	for (const [directory, { url, id }] of pages) {
		const { html, scripts } = await renderer.render(url.href, id);
		const [, head, body] =
			/<head>(.*?)<\/head><body>(.*)<\/body><\/html>$/s.exec(html) ?? [];
		if (head === undefined || !body)
			throw new Error(`Invalid React document for ${url.href}`);
		const code = scripts.join(";\n");
		const digest = createHash("sha256").update(code).digest("hex");
		const source = `hydrate-${digest}.js`;
		const page = shell
			.replace("</head>", () => `${head}</head>`)
			.replace(mount, () => `${body}<script src="/${source}"></script>`);
		await mkdir(join(out, directory), { recursive: true });
		await writeFile(join(out, source), code, { flag: "wx" });
		await writeFile(join(out, directory, "index.html"), page, {
			flag: directory ? "wx" : "w",
		});
		urls.push(
			`<url><loc>${url.href.replaceAll("&", "&amp;").replaceAll("'", "&apos;")}</loc></url>`,
		);
	}
	if (!pages.has("")) await rm(index);
	const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.sort().join("\n")}\n</urlset>\n`;
	await writeFile(join(out, "sitemap.xml"), sitemap, { flag: "wx" });
}

/** Build the React route tree into HTML documents alongside the Vite client. */
export function staticSitePlugin(domain: string): Plugin {
	const origin = new URL(`https://${domain}`);
	if (origin.host !== domain.toLowerCase())
		throw new Error(
			"Static rendering needs an app domain without a protocol or path.",
		);
	return {
		name: "slotform:static",
		apply: "build",
		config(config) {
			const root = config.root ?? process.cwd();
			return {
				environments: {
					ssr: {
						resolve: {
							noExternal: true,
							external: ["react", "react-dom", "@tanstack/react-router"],
						},
						build: {
							ssr: join(root, "static.tsx"),
							outDir: join(root, `render-${randomUUID()}`),
							copyPublicDir: false,
							reportCompressedSize: false,
							rolldownOptions: { output: { entryFileNames: "render.mjs" } },
						},
					},
				},
				builder: {
					async buildApp(builder) {
						const { client, ssr } = builder.environments;
						if (!client || !ssr)
							throw new Error(
								"Static rendering needs the client and SSR build environments.",
							);
						const out = resolve(client.config.root, client.config.build.outDir);
						const temp = resolve(ssr.config.root, ssr.config.build.outDir);
						if (!/^render-[0-9a-f-]+$/.test(relative(root, temp)))
							throw new Error("Unexpected static render directory.");
						await mkdir(temp);
						try {
							await builder.build(client);
							await builder.build(ssr);
							await generateSite(out, join(temp, "render.mjs"), origin);
						} finally {
							await rm(temp, { recursive: true, force: true });
						}
					},
				},
			};
		},
	};
}
