import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { GENERATED_DIR } from "@slotform/cli";
import { slug } from "../slug.ts";
import type { ControlPoint } from "../ui/aim.ts";
import { press } from "../ui/press.ts";
import { HEIGHT, SHOT_MAX_HEIGHT, WIDTHS } from "../widths.ts";
import { withLease } from "./browser.ts";
import { call, prepare, settle } from "./page-code.ts";
import { parseList } from "./select.ts";
import type { Tab } from "./tab.ts";

export interface Target {
	url: string;
	cwd: string;
	dir: string;
	full: boolean;
	settle: number;
	cookie?: string;
	signIn?: string;
}

export const messageOf = (error: unknown): string =>
	error instanceof Error ? error.message : String(error);

const routeSlug = (route: string): string => slug(route) || "index";

const shotName = (name: string, width: number, mode: string): string =>
	`${name}-${width}-${mode}.png`;

export const DEFAULT_MODE = "dark";

export function parseWidth(value: unknown, at: string): number {
	if (
		typeof value !== "number" ||
		!Number.isInteger(value) ||
		value < 200 ||
		value > 4000
	)
		throw new Error(`${at} is not a width in px (200 to 4000)`);
	return value;
}

export function parseMode(value: unknown, at: string): string {
	if (value !== "light" && value !== "dark")
		throw new Error(`${at} is not light or dark`);
	return value;
}

function parseWidthList(value: unknown): number[] {
	const items = parseList(value);
	if (items.length === 0) return [...WIDTHS];
	return items.map((item) => parseWidth(Number(item), `--width: ${item}`));
}

function parseModes(value: unknown): string[] {
	const modes = parseList(value);
	if (modes.length === 0) return [DEFAULT_MODE];
	return modes.map((mode) => parseMode(mode, `--mode: ${mode}`));
}

function parseCookie(
	value: unknown,
): { name: string; value: string } | undefined {
	if (value === undefined) return undefined;
	const text = String(value);
	const at = text.indexOf("=");
	if (at < 1) throw new Error("--cookie: give name=value");
	return { name: text.slice(0, at), value: text.slice(at + 1) };
}

function parseSettle(value: unknown): number {
	if (value === undefined) return 10_000;
	const ms = Number(value);
	if (!Number.isFinite(ms) || ms < 0)
		throw new Error("--settle: give milliseconds");
	return ms;
}

const local = (host: string): boolean =>
	host === "localhost" ||
	host.endsWith(".localhost") ||
	host === "[::1]" ||
	/^127\.\d+\.\d+\.\d+$/.test(host);

function parseReach(value: unknown): Set<string> {
	if (value === undefined) return new Set();
	return new Set(
		parseList(value).map((origin) => {
			const url = URL.parse(origin);
			if (!url || url.origin === "null")
				throw new Error(
					`--reach: ${origin} is not an origin, like https://app.example`,
				);
			return url.origin;
		}),
	);
}

function reached(flag: string, url: URL, reach: Set<string>): string {
	if (local(url.hostname) || reach.has(url.origin)) return url.href;
	throw new Error(
		`${flag}: ${url.origin} is not on this machine's loopback, so it is refused before any contact; when it is a destination you declared, name it with --reach ${url.origin}`,
	);
}

function parseApp(value: unknown, reach: Set<string>): string {
	const url = typeof value === "string" ? URL.parse(value) : null;
	if (!url)
		throw new Error(
			"--url: give the app's address, like http://localhost:3000",
		);
	return reached("--url", url, reach);
}

export function target(flags: Record<string, unknown>, cwd: string): Target {
	const reach = parseReach(flags.reach);
	const url = parseApp(flags.url, reach);
	const link = flags["sign-in"];
	return {
		url,
		cwd,
		dir: resolve(
			cwd,
			typeof flags.shots === "string"
				? flags.shots
				: join(GENERATED_DIR, "shots"),
		),
		full: flags.full === true,
		settle: parseSettle(flags.settle),
		cookie: typeof flags.cookie === "string" ? flags.cookie : undefined,
		signIn:
			typeof link === "string"
				? reached("--sign-in", new URL(link, url), reach)
				: undefined,
	};
}

export async function signIn(
	scope: { tab(): Promise<Tab> },
	target: Target,
): Promise<void> {
	const link = target.signIn;
	if (!link) return;
	const tab = await scope.tab();
	await closeAfter(tab, async () => {
		await setCookie(tab, target);
		await prepare(tab, target.cwd);
		await tab.goto(new URL(link, target.url).href);
		await settle(tab, target.settle);
	});
}

async function setCookie(tab: Tab, target: Target): Promise<void> {
	const cookie = parseCookie(target.cookie);
	if (cookie) await tab.cookie(cookie.name, cookie.value, target.url);
}

export async function closeAfter(
	tab: Tab,
	work: () => Promise<void>,
): Promise<void> {
	try {
		await work();
	} catch (error) {
		await tab.close().catch((closeError: unknown) => {
			console.error(`closing the tab failed: ${messageOf(closeError)}`);
		});
		throw error;
	}
	await tab.close();
}

export class Page {
	failures: string[] = [];
	notes: string[] = [];
	shots: string[] = [];
	private expected: string | undefined;
	private readonly held: { zoom?: number; pointer?: "touch" | "mouse" } = {};

	readonly tab: Tab;
	readonly target: Target;
	width: number;
	readonly mode: string;

	private constructor(tab: Tab, target: Target, width: number, mode: string) {
		this.tab = tab;
		this.target = target;
		this.width = width;
		this.mode = mode;
	}

	static async open(
		scope: { tab(): Promise<Tab> },
		target: Target,
		width: number,
		mode: string,
	): Promise<Page> {
		const tab = await scope.tab();
		await tab.media(mode);
		await tab.device(width, HEIGHT);
		await prepare(tab, target.cwd);
		await setCookie(tab, target);
		return new Page(tab, target, width, mode);
	}

	async goto(path: string): Promise<void> {
		await this.tab.goto(new URL(path, this.target.url).href);
		await this.quiet();
	}

	private size(height = HEIGHT): Promise<void> {
		return this.tab.device(this.width, height, this.held);
	}

	async resize(width: number): Promise<void> {
		this.width = width;
		await this.size();
		await this.quiet();
	}

	async zoom(percent: number): Promise<void> {
		this.held.zoom = percent / 100;
		await this.size();
		await this.quiet();
	}

	async pointer(kind: "touch" | "mouse"): Promise<void> {
		this.held.pointer = kind;
		await this.size();
		await this.quiet();
	}

	async text(percent: number): Promise<void> {
		await this.tab.evaluate(
			`document.documentElement.style.fontSize = "${percent}%"`,
		);
		await this.quiet();
	}

	async quiet(): Promise<void> {
		const busy = await settle(this.tab, this.target.settle);
		if (busy)
			this.notes.push(`${this.label}: settle: ${busy}, shot as it stood`);
	}

	expects(effect: string): void {
		this.expected = effect;
	}

	report(line: string): void {
		this.failures.push(`${this.label}: ${line}`);
	}

	review(remaining: number): boolean {
		for (const dialog of this.tab.dialogs)
			this.report(`${dialog}: dismissed, never accepted`);
		const writes = [
			...this.tab.writes,
			...[...this.tab.socketSends].map(
				([socket, count]) =>
					`${count} message${count === 1 ? "" : "s"} on ${socket} (content not recorded)`,
			),
		];
		this.tab.socketSends.clear();
		if (writes.length === 0) return false;
		const wrote = `wrote ${writes.join(", ")}`;
		if (remaining === 0) this.notes.push(`${this.label}: ${wrote}`);
		else
			this.report(
				`${wrote}; the ${remaining} remaining size${remaining === 1 ? "" : "s"} did not run, so the write is not replayed`,
			);
		return true;
	}

	get label(): string {
		return `${this.width}px ${this.mode}`;
	}

	async open(text: string): Promise<void> {
		const failure = await press(
			{
				aim: (align) =>
					call<ControlPoint | null>(
						this.tab,
						`aim(${JSON.stringify(text)}, ${JSON.stringify(align)})`,
					),
				click: (x, y) => this.tab.click(x, y),
				landed: () => call<string | null>(this.tab, "landed()"),
			},
			text,
		);
		if (failure) throw new Error(failure);
		await this.quiet();
	}

	async shoot(name: string): Promise<void> {
		let height = HEIGHT;
		if (this.target.full) {
			for (
				let hidden = await call<number>(this.tab, "hiddenHeight()");
				hidden > 0 && height < SHOT_MAX_HEIGHT;
				hidden = await call<number>(this.tab, "hiddenHeight()")
			) {
				height = Math.min(height + hidden, SHOT_MAX_HEIGHT);
				await this.size(height);
				await this.quiet();
			}
		}
		const file = join(this.target.dir, shotName(name, this.width, this.mode));
		await mkdir(dirname(file), { recursive: true });
		await writeFile(file, await this.tab.screenshot(), { flag: "wx" }).catch(
			(error: NodeJS.ErrnoException) => {
				if (error.code !== "EEXIST") throw error;
				throw new Error(
					`${file} is already there; a run never writes over earlier output, so point --shots at an empty directory`,
				);
			},
		);
		this.shots.push(
			this.expected === undefined
				? file
				: `${file} (expected: ${this.expected})`,
		);
		this.expected = undefined;
		if (height !== HEIGHT) await this.size();
	}
}

export function printRun(label: string, pages: Page[]): void {
	const shots = pages.flatMap((page) => page.shots);
	const failures = pages.flatMap((page) => page.failures);
	const notes = pages.flatMap((page) => page.notes);
	console.log(
		[`${label}: ${shots.length} shots`, ...shots, ...notes].join("\n"),
	);
	if (failures.length > 0) {
		console.log(failures.join("\n"));
		throw new Error(`${label}: ${failures.length} failures`);
	}
}

export async function shoot(
	flags: Record<string, unknown>,
	cwd: string,
	env: NodeJS.ProcessEnv,
): Promise<void> {
	const app = target(flags, cwd);
	const routes = parseList(flags.route);
	if (routes.length === 0)
		throw new Error("--route: give the routes to shoot, like /,/deploys");
	const widths = parseWidthList(flags.width);
	const modes = parseModes(flags.mode);
	const pages: Page[] = [];
	await withLease(env, async (lease) => {
		const scope = await lease.context();
		await signIn(scope, app);
		const each = modes.flatMap((mode) =>
			widths.map((width) => ({ width, mode })),
		);
		for (const [index, { width, mode }] of each.entries()) {
			const page = await Page.open(scope, app, width, mode);
			pages.push(page);
			await closeAfter(page.tab, async () => {
				for (const route of routes) {
					try {
						await page.goto(route);
						await page.shoot(routeSlug(route));
					} catch (error) {
						page.report(`${route}: ${messageOf(error)}`);
					}
				}
			});
			if (page.review(each.length - index - 1)) break;
		}
	});
	printRun("slotform screens shoot", pages);
}
