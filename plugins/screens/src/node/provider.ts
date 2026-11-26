import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import {
	assertBrowserApiWrite,
	assertBrowserFileAccess,
	defineBrowserProvider,
	resolveScreenshotPath,
} from "@vitest/browser";
import type { BrowserCommands } from "vitest/internal/browser";
import type {
	BrowserCommand,
	BrowserProvider,
	BrowserProviderOption,
	InlineConfig,
	TestProject,
} from "vitest/node";
import { START_VIEWPORT } from "../widths.ts";
import { type Lease, openLease, type Scope } from "./browser.ts";
import type { Clip, Tab } from "./tab.ts";

// Vitest's browser provider over the shared Chrome (`browser.ts`): one browser
// context per session, a tab in it, reduced
// motion and a device scale of 1. The run draws and judges the page itself, so
// the commands it needs are the viewport, a screenshot, and the inputs the
// checks send (`inputCommands`).

declare module "vitest/node" {
	interface BrowserCommandContext {
		tab: Tab;
	}
}

const viewport: BrowserCommand<[{ width: number; height: number }]> = (
	{ tab },
	{ width, height },
) => tab.viewport(width, height);

interface ScreenshotOptions {
	path?: string;
	save?: boolean;
	// What `page.screenshot({ element })` sends: the element as a CSS selector.
	element?: { selector: string };
	mask?: unknown;
}

// The part of an element's box the viewport shows: the tester iframe
// (`data-vitest`, Vitest's own mark) holds the story, so the box is the
// element's inside it moved by the iframe's.
const boxOf = (selector: string) => `(() => {
	const frame = document.querySelector("iframe[data-vitest]");
	const element = frame?.contentDocument?.querySelector(${JSON.stringify(selector)});
	if (!frame || !element) return null;
	const at = frame.getBoundingClientRect();
	const box = element.getBoundingClientRect();
	const x = Math.max(0, at.x + box.x);
	const y = Math.max(0, at.y + box.y);
	const right = Math.min(innerWidth, at.x + box.right);
	const bottom = Math.min(innerHeight, at.y + box.bottom);
	return right > x && bottom > y ? { x, y, width: right - x, height: bottom - y } : null;
})()`;

// The page the run draws in: the tester iframe fills the viewport, so the shot
// is the viewport, or an element's box within it.
const takeScreenshot: BrowserCommand<[string, ScreenshotOptions]> = async (
	context,
	name,
	options,
) => {
	if (!context.testPath)
		throw new Error("Cannot take a screenshot without a test path");
	if (options.mask)
		throw new Error("the screens browser takes no screenshot with a mask");
	const clip = options.element
		? await context.tab.evaluate<Clip | null>(boxOf(options.element.selector))
		: undefined;
	if (clip === null)
		throw new Error(`no element ${options.element?.selector} to shoot`);
	const path = resolveScreenshotPath(
		context.testPath,
		name,
		context.project.config,
		options.path,
	);
	const buffer = await context.tab.screenshot(clip);
	if (options.save) {
		assertBrowserApiWrite(context.project, path);
		assertBrowserFileAccess(context.project, path);
		await mkdir(dirname(path), { recursive: true });
		await writeFile(path, buffer);
	}
	return { buffer, path };
};

// The inputs the checks send. They name the config's `browser.commands`: the
// page's `commands` module lists a command only if it is registered before the
// first page opens, which the provider, built lazily, is not.
const press: BrowserCommand<[number, number]> = ({ tab }, x, y) =>
	tab.click(x, y);
const key: BrowserCommand<[string]> = ({ tab }, name) => tab.key(name);
const rest: BrowserCommand<[]> = ({ tab }) => tab.rest();

export const inputCommands = { press, key, rest };

const commands = {
	__vitest_viewport: viewport,
	__vitest_takeScreenshot: takeScreenshot,
};

class ChromeProvider implements BrowserProvider {
	name = "chrome";
	supportsParallelism = true;
	private lease: Promise<Lease> | undefined;
	private scopes = new Map<string, Scope>();
	private tabs = new Map<string, Tab>();

	private env: NodeJS.ProcessEnv;

	constructor(project: TestProject, env: NodeJS.ProcessEnv) {
		this.env = env;
		// Vitest's internal `__vitest_*` commands are not in its public
		// `BrowserCommands` type, and `Object.entries` widens the union.
		for (const [name, command] of Object.entries(commands))
			project.browser?.registerCommand(
				name as keyof BrowserCommands,
				command as BrowserCommand<unknown[]>,
			);
		// A terminated run leaves the shared browser without its contexts.
		const release = () => void this.close();
		process.once("SIGINT", release);
		process.once("SIGTERM", release);
	}

	getCommandsContext(sessionId: string) {
		const tab = this.tabs.get(sessionId);
		if (!tab) throw new Error(`no page for the session ${sessionId}`);
		return { tab };
	}

	async openPage(sessionId: string, url: string): Promise<void> {
		this.lease ??= openLease(this.env);
		const scope = await (await this.lease).context();
		this.scopes.set(sessionId, scope);
		const tab = await scope.tab();
		this.tabs.set(sessionId, tab);
		await tab.viewport(START_VIEWPORT.width, START_VIEWPORT.height);
		await tab.goto(url, 60_000);
	}

	async close(): Promise<void> {
		const lease = this.lease;
		this.lease = undefined;
		this.tabs.clear();
		this.scopes.clear();
		await (await lease)?.release();
	}
}

// The provider the generated Vitest config names: `provider: chrome(process.env)`.
export function chrome(env: NodeJS.ProcessEnv): BrowserProviderOption {
	return defineBrowserProvider({
		name: "chrome",
		supportedBrowser: ["chromium"],
		providerFactory: (project) => new ChromeProvider(project, env),
	});
}

export { DESKTOP, PHONE } from "../widths.ts";

// The browser half of a Vitest run over Storybook stories in the shared Chrome,
// the screens run's and the showcase roster's: one renderer per parallel page,
// so two open at most, with reduced motion, so every transition snaps and a
// story is judged at rest.
export function browserProject(
	env: NodeJS.ProcessEnv,
): Pick<InlineConfig, "testTimeout" | "maxWorkers" | "browser"> {
	return {
		testTimeout: 120_000,
		maxWorkers: 2,
		browser: {
			enabled: true,
			headless: true,
			provider: chrome(env),
			commands: inputCommands,
			instances: [{ browser: "chromium", viewport: { ...START_VIEWPORT } }],
		},
	};
}
