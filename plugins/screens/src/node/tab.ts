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

export class Tab {
	touch = false;
	readonly writes: string[] = [];
	readonly dialogs: string[] = [];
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
				if (!READS.has(p.request.method))
					this.writes.push(`${p.request.method} ${p.request.url}`);
				this.open.set(p.requestId, {
					type: p.type ?? "",
					mime: "",
					headersAt: 0,
				});
				this.lastNet = Date.now();
			},
		);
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
		return this.send("Emulation.setEmulatedMedia", {
			features: [
				{ name: "prefers-reduced-motion", value: "reduce" },
				...(mode ? [{ name: "prefers-color-scheme", value: mode }] : []),
			],
		});
	}

	async viewport(width: number, height: number): Promise<void> {
		await this.send("Emulation.setDeviceMetricsOverride", {
			width,
			height,
			deviceScaleFactor: 1,
			mobile: false,
		});
	}

	async device(width: number, height: number): Promise<void> {
		await this.viewport(width, height);
		const touch = width < TOUCH_BELOW;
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
