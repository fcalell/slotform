import { readFile } from "node:fs/promises";
import { relative, resolve, sep } from "node:path";
import { Worker } from "node:worker_threads";
import { GENERATED_DIR, plugin } from "@slotform/cli";
import { cliSlots } from "@slotform/cli/cli-slots";
import { type Output, writeOutputGroup } from "@slotform/cli/outputs";
import { react } from "@slotform/react";
import { type AppPlugin, vite } from "@slotform/vite";
import { z } from "zod";
import manifest from "../package.json" with { type: "json" };

const CONTENT = "content/docs";
const GENERATED = `${GENERATED_DIR}/docs`;
const DATA = `${GENERATED}/data`;
const indexSchema = z.object({ catalog: z.string(), search: z.string() });

async function indexDocs(root: string): Promise<Output[]> {
	const result = await new Promise<unknown>((accept, reject) => {
		const worker = new Worker(resolve(root, GENERATED, "index-docs.ts"));
		worker.once("message", accept);
		worker.once("error", reject);
		worker.once("exit", (code) =>
			reject(
				new Error(
					`The documentation indexer exited without a result (code ${code}).`,
				),
			),
		);
	});
	const { catalog, search } = indexSchema.parse(result);
	return [
		{ plugin: "docs", path: `${DATA}/catalog.ts`, content: catalog },
		{ plugin: "docs", path: `${DATA}/search.json`, content: search },
	];
}

/** Publish Markdown and MDX under /docs/ in a statically rendered React app. */
export const docs = plugin("docs", {
	label: "Documentation",
	schema: z.strictObject({}),
	requires: ["react"],
	guide: [
		{
			page: "authoring",
			trigger: "Writing documentation or customizing the docs route",
		},
	],
	dependencies: {
		"fumadocs-core": manifest.devDependencies["fumadocs-core"],
		"fumadocs-mdx": manifest.devDependencies["fumadocs-mdx"],
	},
	devDependencies: {
		"@types/mdx": manifest.devDependencies["@types/mdx"],
	},
	contributes: () => [
		cliSlots.initPrompts.contribute(() => ({
			plugin: "react",
			ask: async () => ({ rendering: "static" }),
		})),
		cliSlots.initScaffolds.contribute(async (ctx) => {
			const [dir, routing] = await Promise.all([
				ctx.resolve(react.slots.routesDir),
				ctx.resolve(vite.slots.clientRouting),
			]);
			if (dir === null || routing !== "static")
				throw new Error(
					'Documentation requires React file routes and react({ rendering: "static" }).',
				);
			const from = relative(resolve(ctx.cwd, dir), resolve(ctx.cwd, GENERATED))
				.split(sep)
				.join("/");
			const scaffolds = await Promise.all(
				["docs.$.tsx", "-docs-search.tsx"].map(async (name) => ({
					plugin: "docs",
					target: `${dir}/${name}`,
					content: (await readFile(ctx.template(name), "utf8")).replaceAll(
						"__DOCS__",
						from,
					),
				})),
			);
			if (await ctx.fileExists(`${CONTENT}/index.md`)) return scaffolds;
			return [...scaffolds, ctx.scaffold("index.mdx", `${CONTENT}/index.mdx`)];
		}),
		vite.slots.appPlugins.contribute(
			(): AppPlugin => ({
				imports: [{ source: "fumadocs-mdx/vite", named: ["fumadocsMdx"] }],
				call: {
					kind: "call",
					callee: { kind: "identifier", name: "fumadocsMdx" },
					args: [],
				},
			}),
		),
		cliSlots.artifactFiles.contribute((ctx) =>
			Promise.all(
				["collection.ts", "source.ts", "index-docs.ts"].map(async (name) => ({
					path: `${GENERATED}/${name}`,
					content: (await readFile(ctx.template(name), "utf8")).replaceAll(
						"__CONTENT__",
						CONTENT,
					),
				})),
			),
		),
		cliSlots.postWrite.contribute((ctx) => () => indexDocs(ctx.cwd)),
		cliSlots.devWatchers.contribute((ctx) => {
			let pending = Promise.resolve();
			const refresh = async () =>
				writeOutputGroup(ctx.cwd, DATA, await indexDocs(ctx.cwd));
			return {
				name: "docs",
				path: CONTENT,
				onEdit: () => {
					pending = pending.then(refresh, refresh);
					return pending;
				},
			};
		}),
	],
});
