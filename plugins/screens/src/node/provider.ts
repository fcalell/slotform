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
import type { StoryMedia } from "../ui/host.ts";
import { START_VIEWPORT } from "../widths.ts";
import { type Lease, openLease, type Scope } from "./browser.ts";
import { TURN_TIMEOUT } from "./chrome.ts";
import type { Clip, Tab } from "./tab.ts";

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
	element?: { selector: string };
	mask?: unknown;
}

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

const press: BrowserCommand<[number, number]> = ({ tab }, x, y) =>
	tab.click(x, y);
const key: BrowserCommand<[string]> = ({ tab }, name) => tab.key(name);
const rest: BrowserCommand<[]> = ({ tab }) => tab.rest();
const ax: BrowserCommand<[]> = ({ tab }) => tab.ax();
const prefer: BrowserCommand<[StoryMedia]> = ({ tab }, preferences) =>
	tab.prefer(preferences);

const inputCommands = { press, key, rest, ax, prefer };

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
		for (const [name, command] of Object.entries(commands))
			project.browser?.registerCommand(
				name as keyof BrowserCommands,
				command as BrowserCommand<unknown[]>,
			);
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

export function chrome(env: NodeJS.ProcessEnv): BrowserProviderOption {
	return defineBrowserProvider({
		name: "chrome",
		supportedBrowser: ["chromium"],
		providerFactory: (project) => new ChromeProvider(project, env),
	});
}

export function browserProject(
	env: NodeJS.ProcessEnv,
): Pick<InlineConfig, "testTimeout" | "maxWorkers" | "browser"> {
	return {
		testTimeout: TURN_TIMEOUT,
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
