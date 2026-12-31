import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { parentPort } from "node:worker_threads";
import { fumadocsMdx } from "fumadocs-mdx/vite";
import { runnerImport } from "vite";

const { module } = await runnerImport<typeof import("./source.ts")>(
	resolve(import.meta.dirname, "source.ts"),
	{ root: resolve(import.meta.dirname, ".."), plugins: [fumadocsMdx()] },
);
const search = JSON.stringify(module.search);
const revision = createHash("sha256").update(search).digest("hex");
parentPort?.postMessage({
	catalog: [
		'import type { Node } from "fumadocs-core/page-tree";',
		`export const pages = ${JSON.stringify(module.pages)};`,
		`export const navigation: Node[] = ${JSON.stringify(module.navigation)};`,
		`export const searchRevision = "${revision}";`,
		"",
	].join("\n"),
	search,
});
