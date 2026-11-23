import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { Tab } from "./tab.ts";

// What `shoot` and `drive` judge a page with: docs/architecture/plugins/screens.md, "Judging shoot and drive".

const packageRoot = fileURLToPath(new URL("../..", import.meta.url));

const bundles = new Map<string, Promise<string>>();

// The injected page code, built by the app's own Vite from this package's
// sources, once per app a process judges.
function pageCode(cwd: string): Promise<string> {
	const cached = bundles.get(cwd);
	if (cached) return cached;
	const code = (async () => {
		const entry = createRequire(join(cwd, "package.json")).resolve("vite");
		// The app's own Vite, imported by path: its types are this package's.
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
		// A lib build with `write: false` returns its outputs, not the watcher.
		const [bundle] = (Array.isArray(built) ? built : [built]) as {
			output: { code: string }[];
		}[];
		return bundle?.output[0]?.code ?? "";
	})();
	bundles.set(cwd, code);
	return code;
}

// Puts the page code in the tab, now and in every page it navigates to.
export async function prepare(tab: Tab, cwd: string): Promise<void> {
	const source = await pageCode(cwd);
	await tab.send("Page.addScriptToEvaluateOnNewDocument", { source });
	// Every later document gets the code from the registration above; the
	// current one is best effort.
	await tab.evaluate(source).catch(() => {});
}

// The page code is reached through a global of the page, the one link between
// this process and what `prepare` injected.
export const call = <T>(
	tab: Tab,
	expression: string,
	timeout?: number,
): Promise<T> =>
	tab.evaluate<T>(`globalThis.__slotformScreens.${expression}`, timeout);

export function settle(tab: Tab, cap: number) {
	return call<string>(tab, "READ_BUSY").then((busy) => tab.settle(cap, busy));
}

// The findings on the page in the tab at `width`: horizontal overflow, the
// render walk and axe, one line each.
export async function judge(
	tab: Tab,
	width: number,
	fonts: boolean,
): Promise<string[]> {
	return [
		...(await call<string[]>(tab, `checksAt(${width}, ${fonts})`)),
		// axe over a long page outlasts the reply's default wait.
		...(await call<string[]>(tab, `axeAt(${width})`, 60_000)),
	];
}
