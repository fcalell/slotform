import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { Tab } from "./tab.ts";

const packageRoot = fileURLToPath(new URL("../..", import.meta.url));

const bundles = new Map<string, Promise<string>>();

function pageCode(cwd: string): Promise<string> {
	const cached = bundles.get(cwd);
	if (cached) return cached;
	const code = (async () => {
		const entry = createRequire(join(cwd, "package.json")).resolve("vite");
		const vite = (await import(
			pathToFileURL(entry).href
		)) as typeof import("vite");
		const { build } = vite;
		const built = await build({
			root: packageRoot,
			configFile: false,
			logLevel: "silent",
			build: {
				write: false,
				minify: false,
				lib: {
					entry: join(packageRoot, "src/ui/inject.ts"),
					formats: ["iife"],
					name: "slotformScreens",
				},
			},
		});
		const [bundle] = (Array.isArray(built) ? built : [built]) as {
			output: { code: string }[];
		}[];
		return bundle?.output[0]?.code ?? "";
	})();
	bundles.set(cwd, code);
	return code;
}

export async function prepare(tab: Tab, cwd: string): Promise<void> {
	const source = await pageCode(cwd);
	await tab.send("Page.addScriptToEvaluateOnNewDocument", { source });
	await tab.evaluate(source).catch(() => {});
}

export const call = <T>(tab: Tab, expression: string): Promise<T> =>
	tab.evaluate<T>(`globalThis.__slotformScreens.${expression}`);

export function settle(tab: Tab, cap: number) {
	return call<string>(tab, "READ_BUSY").then((busy) => tab.settle(cap, busy));
}
