import { setTimeout as sleep } from "node:timers/promises";
import { BREAKPOINT_PX } from "@slotform/ui-core/tokens";
import type { Cdp } from "./chrome.ts";

const TOUCH_BELOW = BREAKPOINT_PX.tablet;

const KEYS: Record<string, { code: string; vk: number; text?: string }> = {
	Enter: { code: "Enter", vk: 13, text: "\r" },
	Escape: { code: "Escape", vk: 27 },
	Tab: { code: "Tab", vk: 9 },
	Backspace: { code: "Backspace", vk: 8 },
	Delete: { code: "Delete", vk: 46 },
	Space: { code: "Space", vk: 32, text: " " },
	ArrowUp: { code: "ArrowUp", vk: 38 },
	ArrowDown: { code: "ArrowDown", vk: 40 },
	ArrowLeft: { code: "ArrowLeft", vk: 37 },
	ArrowRight: { code: "ArrowRight", vk: 39 },
	Home: { code: "Home", vk: 36 },
	End: { code: "End", vk: 35 },
	PageUp: { code: "PageUp", vk: 33 },
	PageDown: { code: "PageDown", vk: 34 },
};

interface EvaluateResult {
	exceptionDetails?: { text: string; exception?: { description?: string } };
	result: { value: unknown };
}

export interface Clip {
	x: number;
	y: number;
	width: number;
	height: number;
}

interface OpenRequest {
	type: string;
	mime: string;
	headersAt: number;
}

const HELD_MS = 1500;

function busyRequests(requests: Iterable<OpenRequest>, now: number): number {
	let busy = 0;
	for (const request of requests) {
		if (request.type === "EventSource" || request.mime === "text/event-stream")
			continue;
		if (request.headersAt > 0 && now - request.headersAt >= HELD_MS) continue;
		busy++;
	}
	return busy;
}

const READS = new Set(["GET", "HEAD", "OPTIONS"]);

const TESTER_PATH = "__vitest_test__";

interface FrameTree {
	frame: { id: string; url: string };
	childFrames?: FrameTree[];
}

interface CdpAxValue {
	value?: unknown;
}

interface CdpAxNode {
	nodeId: string;
	ignored: boolean;
	role?: CdpAxValue;
	name?: CdpAxValue;
	description?: CdpAxValue;
	value?: CdpAxValue;
	properties?: { name: string; value: CdpAxValue }[];
	parentId?: string;
	childIds?: string[];
}

/** One node of Chromium's accessibility tree as assistive technology reads it: its role, name, description, value and states (`disabled`, `focused`, `busy`, `invalid`, `expanded`, `checked`, `required`, …), and its depth among the nodes it exposes. */
export interface AxNode {
	role: string;
	name: string;
	description: string;
	value: string;
	states: Record<string, string | number | boolean>;
	depth: number;
}

function axNode(node: CdpAxNode, depth: number): AxNode {
	const said = (value?: CdpAxValue) =>
		value?.value === undefined ? "" : String(value.value);
	const states: AxNode["states"] = {};
	for (const property of node.properties ?? []) {
		const value = property.value.value;
		if (
			typeof value === "string" ||
			typeof value === "number" ||
			typeof value === "boolean"
		)
			states[property.name] = value;
	}
	return {
		role: said(node.role),
		name: said(node.name),
		description: said(node.description),
		value: said(node.value),
		states,
		depth,
	};
}

/** The user preferences a story can turn on in the runner, beside the color scheme its mode sets: forced colors (a high contrast theme) and motion at full. A story asks for them through `host.media`. */
export interface StoryMedia {
	/** The system forces its own palette, as Windows high contrast does. */
	forcedColors?: boolean;
	/** Motion is left at full; the runner otherwise asks for reduced motion. */
	fullMotion?: boolean;
}

export class Tab {
	touch = false;
	private scheme: string | undefined;
	private preferences: StoryMedia = {};
	readonly writes: string[] = [];
	readonly socketSends = new Map<string, number>();
	readonly dialogs: string[] = [];
	private sockets = new Map<string, string>();
	private open = new Map<string, OpenRequest>();
	private lastNet = 0;
	private loaded = new Set<string>();
	private unlisten: (() => void)[] = [];

	readonly cdp: Cdp;
	readonly sessionId: string;
	readonly targetId: string;

	private constructor(cdp: Cdp, sessionId: string, targetId: string) {
		this.cdp = cdp;
		this.sessionId = sessionId;
		this.targetId = targetId;
	}

	static async open(
		cdp: Cdp,
		sessionId: string,
		targetId: string,
	): Promise<Tab> {
		const tab = new Tab(cdp, sessionId, targetId);
		await tab.init();
		return tab;
	}

	send<T = unknown>(method: string, params: object = {}, timeout?: number) {
		return this.cdp.send<T>(method, params, {
			sessionId: this.sessionId,
			timeout,
		});
	}

	private listen<P>(method: string, handler: (params: P) => void): void {
		this.unlisten.push(
			this.cdp.on(method, (params: unknown, sessionId) => {
				if (sessionId === this.sessionId) handler(params as P);
			}),
		);
	}

	private async init(): Promise<void> {
		this.listen(
			"Network.requestWillBeSent",
			(p: {
				requestId: string;
				type?: string;
				request: { method: string; url: string };
			}) => {
				if (!READS.has(p.request.method)) {
					const url = new URL(p.request.url);
					this.writes.push(`${p.request.method} ${url.origin}${url.pathname}`);
				}
				this.open.set(p.requestId, {
					type: p.type ?? "",
					mime: "",
					headersAt: 0,
				});
				this.lastNet = Date.now();
			},
		);
		this.listen(
			"Network.webSocketCreated",
			(p: { requestId: string; url: string }) => {
				const url = new URL(p.url);
				this.sockets.set(p.requestId, `${url.origin}${url.pathname}`);
			},
		);
		this.listen("Network.webSocketFrameSent", (p: { requestId: string }) => {
			const socket = this.sockets.get(p.requestId) ?? "an unknown socket";
			this.socketSends.set(socket, (this.socketSends.get(socket) ?? 0) + 1);
		});
		this.listen(
			"Network.responseReceived",
			(p: { requestId: string; response: { mimeType?: string } }) => {
				const request = this.open.get(p.requestId);
				if (request) {
					request.mime = p.response.mimeType ?? "";
					request.headersAt = Date.now();
				}
			},
		);
		const done = (p: { requestId: string }) => {
			this.open.delete(p.requestId);
			this.lastNet = Date.now();
		};
		this.listen("Network.loadingFinished", done);
		this.listen("Network.loadingFailed", done);
		this.listen(
			"Page.lifecycleEvent",
			(p: { loaderId: string; name: string }) => {
				if (p.name === "load") this.loaded.add(p.loaderId);
			},
		);
		this.listen(
			"Page.javascriptDialogOpening",
			(p: { type: string; message: string }) => {
				this.dialogs.push(
					`a ${p.type} dialog asked ${JSON.stringify(p.message)}`,
				);
				void this.send("Page.handleJavaScriptDialog", { accept: false }).catch(
					() => {},
				);
			},
		);
		await Promise.all([
			this.send("Page.enable"),
			this.send("Page.setLifecycleEventsEnabled", { enabled: true }),
			this.send("Network.enable"),
		]);
		await this.media();
	}

	media(mode?: string): Promise<unknown> {
		this.scheme = mode;
		return this.emulate();
	}

	prefer(preferences: StoryMedia): Promise<unknown> {
		this.preferences = preferences;
		return this.emulate();
	}

	private emulate(): Promise<unknown> {
		const { forcedColors, fullMotion } = this.preferences;
		return this.send("Emulation.setEmulatedMedia", {
			features: [
				{
					name: "prefers-reduced-motion",
					value: fullMotion ? "no-preference" : "reduce",
				},
				{ name: "forced-colors", value: forcedColors ? "active" : "none" },
				...(this.scheme
					? [{ name: "prefers-color-scheme", value: this.scheme }]
					: []),
			],
		});
	}

	async viewport(width: number, height: number, zoom = 1): Promise<void> {
		await this.send("Emulation.setDeviceMetricsOverride", {
			width: Math.round(width / zoom),
			height: Math.round(height / zoom),
			deviceScaleFactor: zoom,
			mobile: false,
		});
	}

	async device(
		width: number,
		height: number,
		{ zoom, pointer }: { zoom?: number; pointer?: "touch" | "mouse" } = {},
	): Promise<void> {
		await this.viewport(width, height, zoom);
		const touch =
			pointer === undefined ? width < TOUCH_BELOW : pointer === "touch";
		if (touch === this.touch) return;
		this.touch = touch;
		await this.send("Emulation.setTouchEmulationEnabled", {
			enabled: touch,
			maxTouchPoints: touch ? 5 : 1,
		});
	}

	async goto(url: string, timeout = 30_000): Promise<void> {
		const end = Date.now() + timeout;
		this.loaded.clear();
		const { errorText, loaderId } = await this.send<{
			errorText?: string;
			loaderId?: string;
		}>("Page.navigate", { url }, timeout);
		if (errorText) throw new Error(`cannot open ${url}: ${errorText}`);
		while (loaderId && !this.loaded.has(loaderId)) {
			const ended = this.cdp.ended(this.sessionId);
			if (ended) throw new Error(`${url} did not load: ${ended}`);
			if (Date.now() > end)
				throw new Error(`${url} did not finish loading within ${timeout} ms`);
			await sleep(50);
		}
	}

	async evaluate<T = unknown>(
		expression: string,
		timeout?: number,
	): Promise<T> {
		const result = await this.send<EvaluateResult>(
			"Runtime.evaluate",
			{ expression, awaitPromise: true, returnByValue: true },
			timeout,
		);
		if (result.exceptionDetails)
			throw new Error(
				`page script failed: ${result.exceptionDetails.exception?.description ?? result.exceptionDetails.text}`,
			);
		return result.result.value as T;
	}

	async settle(cap: number, busy: string): Promise<string | undefined> {
		const end = Date.now() + cap;
		this.lastNet = Date.now();
		await sleep(300);
		while (Date.now() < end) {
			if (
				busyRequests(this.open.values(), Date.now()) === 0 &&
				Date.now() - this.lastNet >= 400
			) {
				const idle = await this.evaluate<boolean>(
					`document.readyState==="complete"&&document.querySelector(${JSON.stringify(busy)})===null`,
				).catch((error: unknown) => {
					if (this.cdp.ended(this.sessionId)) throw error;
					return false;
				});
				if (idle) return undefined;
			}
			await sleep(100);
		}
		return `still busy after ${cap} ms (${busyRequests(this.open.values(), Date.now())} requests open)`;
	}

	async screenshot(clip?: Clip): Promise<Buffer> {
		const { data } = await this.send<{ data: string }>(
			"Page.captureScreenshot",
			{
				format: "png",
				...(clip ? { clip: { ...clip, scale: 1 } } : {}),
			},
		);
		return Buffer.from(data, "base64");
	}

	async click(x: number, y: number): Promise<void> {
		if (this.touch) {
			await this.send("Input.dispatchTouchEvent", {
				type: "touchStart",
				touchPoints: [{ x, y }],
			});
			await this.send("Input.dispatchTouchEvent", {
				type: "touchEnd",
				touchPoints: [],
			});
			return;
		}
		const at = { x, y, button: "left", clickCount: 1 };
		await this.send("Input.dispatchMouseEvent", { ...at, type: "mouseMoved" });
		await this.send("Input.dispatchMouseEvent", {
			...at,
			type: "mousePressed",
		});
		await this.send("Input.dispatchMouseEvent", {
			...at,
			type: "mouseReleased",
		});
	}

	async rest(): Promise<void> {
		if (this.touch) return;
		await this.send("Input.dispatchMouseEvent", {
			type: "mouseMoved",
			x: -1,
			y: -1,
		});
	}

	async key(name: string): Promise<void> {
		const known = KEYS[name];
		if (!known && [...name].length !== 1)
			throw new Error(
				`unknown key "${name}": one of ${Object.keys(KEYS).join(", ")}, or one character`,
			);
		const base = known
			? {
					key: name,
					code: known.code,
					windowsVirtualKeyCode: known.vk,
					text: known.text,
				}
			: { key: name, text: name };
		await this.send("Input.dispatchKeyEvent", {
			...base,
			type: base.text ? "keyDown" : "rawKeyDown",
		});
		await this.send("Input.dispatchKeyEvent", { ...base, type: "keyUp" });
	}

	async type(text: string): Promise<void> {
		for (const char of text) await this.key(char);
	}

	async ax(): Promise<AxNode[]> {
		const { frameTree } = await this.send<{ frameTree: FrameTree }>(
			"Page.getFrameTree",
		);
		const tester = frameTree.frame.url.includes(TESTER_PATH)
			? frameTree.childFrames?.[0]
			: undefined;
		const { nodes } = await this.send<{ nodes: CdpAxNode[] }>(
			"Accessibility.getFullAXTree",
			{ frameId: (tester ?? frameTree).frame.id },
		);
		const byId = new Map(nodes.map((node) => [node.nodeId, node]));
		const drawn: AxNode[] = [];
		const walk = (node: CdpAxNode, depth: number) => {
			const shown = !node.ignored;
			if (shown) drawn.push(axNode(node, depth));
			for (const id of node.childIds ?? []) {
				const child = byId.get(id);
				if (child) walk(child, shown ? depth + 1 : depth);
			}
		};
		const root = nodes.find((node) => node.parentId === undefined);
		if (root) walk(root, 0);
		return drawn;
	}

	async offline(offline: boolean): Promise<void> {
		await this.send("Network.emulateNetworkConditions", {
			offline,
			latency: 0,
			downloadThroughput: -1,
			uploadThroughput: -1,
		});
	}

	async cookie(name: string, value: string, url: string): Promise<void> {
		const { success } = await this.send<{ success: boolean }>(
			"Network.setCookie",
			{
				name,
				value,
				url,
			},
		);
		if (!success)
			throw new Error(`Chrome refused the cookie ${name} for ${url}`);
	}

	async close(): Promise<void> {
		for (const remove of this.unlisten) remove();
		await this.cdp
			.send("Target.closeTarget", { targetId: this.targetId })
			.catch((error: unknown) => {
				if (!this.cdp.closed && !this.cdp.ended(this.sessionId)) throw error;
			});
	}
}
