import { previewGlobals } from "virtual:slotform-screens";
import type { Preview } from "@storybook/react-vite";
import { expect, inject } from "vitest";
import { commands, page } from "vitest/browser";
import { stateTag } from "../node/screens.ts";
import { openedPart, slug } from "../slug.ts";
import { HEIGHT, SHOT_MAX_HEIGHT, WIDTHS } from "../widths.ts";
import { aim, landed } from "./aim.ts";
import { heldReads, startStory, unansweredCalls } from "./answer.ts";
import { fetchingReads } from "./busy.ts";
import { storyClient } from "./client.tsx";
import { repinGlobal, unpinGlobal } from "./globals.ts";
import { hiddenHeight, READ_BUSY } from "./page.ts";
import { press } from "./press.ts";
import { finishPaused, frame, STABLE_FRAMES, settle } from "./settle.ts";

declare module "vitest" {
	interface ProvidedContext {
		screensWidths: number[];
		screensShots: string;
		screensFull: boolean;
		screensOpen: string;
	}
}

declare module "vitest/internal/browser" {
	interface BrowserCommands {
		press(x: number, y: number): Promise<void>;
		key(name: string): Promise<void>;
		rest(): Promise<void>;
	}
}

const widths = (): number[] => {
	const asked = inject("screensWidths");
	return asked?.length ? asked : [...WIDTHS];
};

function shotPath(
	title: string,
	name: string,
	width: number,
	opened?: string,
): string | null {
	const dir = inject("screensShots");
	if (!dir) return null;
	const screen = title.replace(/^Screens\//, "");
	return `${dir}/${screen}/${slug(name)}-${width}${openedPart(opened)}.png`;
}

const LOAD_TIMEOUT = 5000;

const waiting = (): boolean =>
	document.querySelector(READ_BUSY) !== null ||
	fetchingReads(storyClient()) > 0;

async function quiet(busy: () => boolean): Promise<boolean> {
	const end = performance.now() + LOAD_TIMEOUT;
	for (let held = 0; held < STABLE_FRAMES; ) {
		if (performance.now() > end) return false;
		await frame();
		held = busy() ? 0 : held + 1;
	}
	return true;
}

async function loaded(): Promise<string | undefined> {
	if (!(await quiet(waiting)))
		return `still busy: ${[...document.querySelectorAll(READ_BUSY)].map((e) => e.outerHTML.slice(0, 160)).join(" | ") || "a read still fetching"}`;
	await settle(true);
	return undefined;
}

const answering = (): boolean => fetchingReads(storyClient()) > heldReads();

async function answered(): Promise<string | undefined> {
	if (!(await quiet(answering)))
		return "a read the run does not hold is still fetching";
	await settle(false);
	return undefined;
}

let logged: string[] = [];
let release = () => {};

function capture(): void {
	release();
	logged = [];
	const { error, warn } = console;
	const record =
		(level: "error" | "warn", pass: typeof error) =>
		(...args: unknown[]) => {
			logged.push(`console.${level}: ${args.map(String).join(" ")}`);
			pass(...args);
		};
	console.error = record("error", error);
	console.warn = record("warn", warn);
	const onError = (event: ErrorEvent) => logged.push(`error: ${event.message}`);
	window.addEventListener("error", onError);
	release = () => {
		console.error = error;
		console.warn = warn;
		window.removeEventListener("error", onError);
		release = () => {};
	};
}

interface Pins {
	reread: () => void;
	restore: () => void;
}

function unpin(): Pins {
	const root = document.documentElement;
	const pins = previewGlobals.flatMap((global) =>
		global.byViewport && "attribute" in global.apply
			? [{ name: global.name, attribute: global.apply.attribute }]
			: [],
	);
	const values = pins.map((pin) => root.getAttribute(pin.attribute));
	for (const pin of pins) {
		unpinGlobal(pin.name);
		root.removeAttribute(pin.attribute);
	}
	return {
		reread: () => {
			for (const pin of pins) {
				root.setAttribute(pin.attribute, "");
				root.removeAttribute(pin.attribute);
			}
		},
		restore: () => {
			for (const [i, pin] of pins.entries()) {
				repinGlobal(pin.name);
				const value = values[i];
				if (value != null) root.setAttribute(pin.attribute, value);
			}
		},
	};
}

async function shoot(pins: Pins, width: number, path: string): Promise<void> {
	let height = HEIGHT;
	let hidden = inject("screensFull") ? hiddenHeight() : 0;
	while (hidden > 0 && height < SHOT_MAX_HEIGHT) {
		height = Math.min(height + hidden, SHOT_MAX_HEIGHT);
		await page.viewport(width, height);
		pins.reread();
		await settle(false);
		hidden = hiddenHeight();
	}
	finishPaused();
	await page.screenshot({ path });
}

async function clean(): Promise<void> {
	await commands.rest();
	const active = document.activeElement;
	if (active instanceof HTMLElement && active !== document.body) active.blur();
	await settle(false);
}

async function opened(
	pins: Pins,
	title: string,
	width: number,
	text: string,
	path: string | null,
): Promise<string | undefined> {
	await clean();
	const failure = await press(
		{
			aim: async (align) => aim(text, align),
			click: (x, y) => {
				const frame = window.frameElement?.getBoundingClientRect();
				return commands.press(x + (frame?.left ?? 0), y + (frame?.top ?? 0));
			},
			landed: async () => landed(),
		},
		text,
	);
	if (failure) return `--open: ${failure} on ${title} at ${width}px`;
	await settle(true);
	if (path) await shoot(pins, width, path);
	await commands.key("Escape");
	await clean();
	return undefined;
}

async function resize(pins: Pins, width: number): Promise<void> {
	await page.viewport(width, HEIGHT);
	pins.reread();
	await settle(false);
}

async function visit(
	loading: boolean,
	title: string,
	shot: (width: number, opened?: string) => string | null,
): Promise<string[]> {
	const failures: string[] = [];
	if (!loading) {
		const busy = await loaded();
		if (busy) failures.push(`settle: ${busy}`);
	}
	const { innerWidth, innerHeight } = window;
	await settle(true);
	const pins = unpin();
	try {
		for (const width of widths()) {
			await resize(pins, width);
			if (loading) {
				const busy = await answered();
				if (busy) failures.push(`settle: ${busy}`);
			}
			const path = shot(width);
			if (path) await shoot(pins, width, path);
		}
		const text = inject("screensOpen");
		if (text) {
			for (const width of widths()) {
				await resize(pins, width);
				const failure = await opened(
					pins,
					title,
					width,
					text,
					shot(width, text),
				);
				if (failure) failures.push(failure);
			}
		}
	} finally {
		pins.restore();
		await page.viewport(innerWidth, innerHeight);
	}
	return failures;
}

const checks: Preview = {
	beforeEach: () => {
		startStory();
		capture();
	},
	afterEach: async ({ tags, title, name }) => {
		const failures = await visit(
			tags.includes(stateTag("loading")),
			title,
			(width, open) => shotPath(title, name, width, open),
		);
		failures.push(...unansweredCalls(), ...logged);
		release();
		expect(failures, "checks").toEqual([]);
	},
};

export default checks;
