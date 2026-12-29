import type { IconName } from "@slotform/ui-core/descriptors";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { pageFaces } from "../../lib/faces.ts";
import { loadGlyph } from "../../lib/glyph.ts";
import {
	HELLO,
	type Heard,
	type SealedLook,
	type Told,
} from "../../lib/sealed-line.ts";
import { Loading, LoadingRows } from "../loading/index.tsx";

const TICK = 2000;
const TICKS_SILENT = 3;
const LEAVES_IN = 12_000;
const PRESS_LASTS = 5000;
const LONGEST = 256 * 1024;
const MOST = 400;
const TALLEST = 30_000;

let stuckUntil = 0;

const isHeard = (value: unknown): value is Heard =>
	typeof value === "object" && value !== null;

function heardIn(data: unknown): Heard | undefined {
	if (typeof data !== "string" || data.length > LONGEST) return undefined;
	try {
		const value: unknown = JSON.parse(data);
		return isHeard(value) ? value : undefined;
	} catch {
		return undefined;
	}
}

function appAround(element: Element): Element {
	for (let at: Element | null = element; at; at = at.parentElement)
		if (getComputedStyle(at).containerName === "app") return at;
	return document.documentElement;
}

function lookOf(frame: Element, app: Element): SealedLook {
	const { colorScheme } = getComputedStyle(frame);
	const root = document.documentElement;
	return {
		dark: colorScheme === "dark",
		accent: getComputedStyle(root).getPropertyValue("--accent"),
		lang: root.lang,
		across: app.clientWidth,
	};
}

/** What the app hears from the page in a `Sandbox`. */
export interface SandboxHears {
	/** The page inside is there. What it answers with hears every message of the page. `takePress` says whether the person pressed something or a key in the page in the last five seconds. Each press is given once. */
	onOpen: (
		send: (message: unknown) => void,
		takePress: () => boolean,
	) => (message: unknown) => void;
	/** The page inside is drawn, and the frame is as high as it. */
	onDrawn?: () => void;
	/** The page inside broke, sent too much or answers no more. It is gone. */
	onEnd: () => void;
	/** What the page would say in a notice. */
	onToast?: (sentence: string) => void;
}

function Frame({
	title,
	src,
	...hears
}: { title: string; src: string } & SandboxHears) {
	const frame = useRef<HTMLIFrameElement>(null);
	const [height, setHeight] = useState<number>();
	const onOpen = useEffectEvent(hears.onOpen);
	const onEnd = useEffectEvent(hears.onEnd);
	const onToast = useEffectEvent((sentence: string) =>
		hears.onToast?.(sentence),
	);
	const onDrawn = useEffectEvent(() => hears.onDrawn?.());
	const drawn = height !== undefined;
	useEffect(() => {
		if (drawn) onDrawn();
	}, [drawn]);
	useEffect(() => {
		const element = frame.current;
		if (!element) return;
		const app = appAround(element);
		const { port1: port, port2: given } = new MessageChannel();
		let line: ((message: unknown) => void) | undefined;
		let secret = "";
		let pressedAt = Number.NEGATIVE_INFINITY;
		let loaded = false;
		let waits = 0;
		let count = 0;
		let ended = false;
		const tell = (told: Told) => port.postMessage(told);
		const end = () => {
			if (ended) return;
			disconnect();
			element.remove();
			onEnd();
		};
		const counted = (): boolean => {
			count += 1;
			if (count > MOST) end();
			return !ended;
		};
		const wear = () => tell({ look: lookOf(element, app) });
		const hear = (heard: Heard) => {
			if ("height" in heard) {
				const high = Number(heard.height);
				if (high >= 0) setHeight(Math.min(high, TALLEST));
			} else if ("glyph" in heard)
				void loadGlyph(heard.glyph as IconName).then((data) => {
					if (data && !ended) tell({ glyph: heard.glyph as IconName, data });
				});
			else if ("alive" in heard) waits = 0;
			else if ("toast" in heard) onToast(String(heard.toast));
			else if ("leaves" in heard) {
				if (document.activeElement === element)
					element.dispatchEvent(
						new KeyboardEvent("keydown", {
							key: "Escape",
							bubbles: true,
							cancelable: true,
						}),
					);
			} else if ("failed" in heard) end();
			else if ("say" in heard) line?.(heard.say);
		};
		port.onmessage = ({ data }: MessageEvent<unknown>) => {
			if (!counted()) return;
			if (data === secret) {
				pressedAt = performance.now();
				return;
			}
			const heard = heardIn(data);
			if (heard) hear(heard);
			else end();
		};
		const opened = ({ source, data }: MessageEvent) => {
			if (ended || source !== element.contentWindow) return;
			if (line || typeof data !== "string" || !data.startsWith(HELLO))
				return end();
			secret = data.slice(HELLO.length);
			line = onOpen(
				(say) => {
					if (!ended) tell({ say });
				},
				() => {
					const fresh = performance.now() - pressedAt < PRESS_LASTS;
					pressedAt = Number.NEGATIVE_INFINITY;
					return fresh;
				},
			);
			wear();
			void pageFaces().then((faces) => ended || tell({ faces }));
			element.contentWindow?.postMessage(null, "*", [given]);
		};
		const load = () => {
			loaded = true;
		};
		const second = setInterval(() => {
			count = 0;
		}, 1000);
		const pulse = setInterval(() => {
			if (!loaded || document.visibilityState === "hidden") return;
			if (waits === TICKS_SILENT) {
				if (line) stuckUntil = Date.now() + LEAVES_IN;
				end();
				return;
			}
			waits += 1;
			tell({ alive: waits });
		}, TICK);
		const looks = new MutationObserver(wear);
		looks.observe(document.documentElement, {
			attributeFilter: ["class", "style", "lang"],
		});
		const widths = new ResizeObserver(wear);
		widths.observe(app);
		element.addEventListener("load", load);
		window.addEventListener("message", opened);
		const disconnect = () => {
			if (ended) return;
			ended = true;
			pressedAt = Number.NEGATIVE_INFINITY;
			port.close();
			clearInterval(second);
			clearInterval(pulse);
			looks.disconnect();
			widths.disconnect();
			element.removeEventListener("load", load);
			window.removeEventListener("message", opened);
		};
		return disconnect;
	}, []);
	return (
		<div className="relative">
			{!drawn && (
				<Loading>
					<LoadingRows rows={3} />
				</Loading>
			)}
			<iframe
				ref={frame}
				title={title}
				src={src}
				sandbox="allow-scripts"
				referrerPolicy="no-referrer"
				className={
					drawn
						? "block w-full border-0"
						: "invisible absolute inset-0 size-full border-0"
				}
				style={{ height }}
			/>
		</div>
	);
}

/** A page of a server that runs its own scripts, in a frame that reaches nothing outside itself. It wears the look of the app, is as high as what it draws, and has no ground of its own. The page inside is drawn with `seal`. */
export function Sandbox(props: { title: string; src: string } & SandboxHears) {
	const [waits, setWaits] = useState(() => stuckUntil - Date.now());
	useEffect(() => {
		if (waits <= 0) return;
		const timer = setTimeout(() => setWaits(0), waits);
		return () => clearTimeout(timer);
	}, [waits]);
	if (waits > 0)
		return (
			<Loading>
				<LoadingRows rows={3} />
			</Loading>
		);
	return <Frame key={props.src} {...props} />;
}
