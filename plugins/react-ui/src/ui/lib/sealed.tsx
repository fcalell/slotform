import { isComposing } from "@ui-sdk/core";
import { Component, type ReactNode, Suspense, useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import { glyphCame } from "./glyphs/asked.ts";
import { Measure, type Panel, PortalContainer } from "./portal.ts";
import {
	type Face,
	openLine,
	type SealedLook,
	type Told,
	tell,
} from "./sealed-line.ts";
import { sendToasts } from "./toasts-out.ts";

const ROOM = 16;

const hex = (byte: number) => byte.toString(16).padStart(2, "0");

function uuid(): ReturnType<Crypto["randomUUID"]> {
	const bytes = crypto.getRandomValues(new Uint8Array(16));
	bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
	bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
	const text = [...bytes].map(hex).join("");
	return `${text.slice(0, 8)}-${text.slice(8, 12)}-${text.slice(12, 16)}-${text.slice(16, 20)}-${text.slice(20)}`;
}

if (!isSecureContext) crypto.randomUUID = uuid;

const clip = document.createElement("div");
const app = document.createElement("div");
const page = document.createElement("div");
const inside = document.createElement("div");
clip.className = "w-screen overflow-x-clip";
app.className = "relative @container/app font-sans text-ink antialiased";
page.className = "relative w-screen";
page.append(inside);
app.append(page);
clip.append(app);

let height = -1;

const panels = new Map<HTMLElement, Panel>();
let frame: number | undefined;

function topOf(element: HTMLElement): number {
	const panel = panels.get(element);
	const rect =
		panel?.anchor?.() ?? panel?.trigger.current?.getBoundingClientRect();
	if (!rect) return ROOM;
	const parent = panel?.parent?.current;
	const origin = parent
		? topOf(parent) - parent.getBoundingClientRect().top
		: window.scrollY;
	return origin + rect.y + rect.height + ROOM;
}

function measure(): void {
	frame = undefined;
	let bottom = inside.offsetHeight;
	for (const el of panels.keys()) {
		if (!el.isConnected || !el.getClientRects().length) continue;
		bottom = Math.max(bottom, topOf(el) + el.offsetHeight + ROOM);
	}
	const next = Math.ceil(bottom);
	if (next === height) return;
	height = next;
	tell({ height });
}

function schedule() {
	frame ??= requestAnimationFrame(measure);
}

function observe(el: HTMLElement, panel: Panel) {
	panels.set(el, panel);
	const sizes = new ResizeObserver(schedule);
	sizes.observe(el);
	const trigger = panel.trigger.current;
	if (trigger) sizes.observe(trigger);
	schedule();
	return () => {
		sizes.disconnect();
		panels.delete(el);
		schedule();
	};
}

function Drawn({ children }: { children: ReactNode }) {
	useLayoutEffect(() => {
		measure();
		const sizes = new ResizeObserver(schedule);
		sizes.observe(inside);
		const changes = new MutationObserver(schedule);
		changes.observe(page, {
			childList: true,
			subtree: true,
			characterData: true,
		});
		window.addEventListener("scroll", schedule, true);
		document.addEventListener("selectionchange", schedule);
		return () => {
			sizes.disconnect();
			changes.disconnect();
			window.removeEventListener("scroll", schedule, true);
			document.removeEventListener("selectionchange", schedule);
			if (frame !== undefined) cancelAnimationFrame(frame);
			frame = undefined;
		};
	}, []);
	return <Measure value={observe}>{children}</Measure>;
}

const failed = () => tell({ failed: true });

class Whole extends Component<{ children: ReactNode }, { broken: boolean }> {
	override state = { broken: false };

	static getDerivedStateFromError() {
		return { broken: true };
	}

	override componentDidCatch() {
		failed();
	}

	override render() {
		return !this.state.broken && this.props.children;
	}
}

function wear({ dark, accent, lang, across }: SealedLook): void {
	const root = document.documentElement;
	root.classList.toggle("dark", dark);
	root.style.setProperty("--accent", accent);
	root.lang = lang;
	app.style.width = `${across}px`;
}

async function load({ family, source, ...how }: Face): Promise<void> {
	document.fonts.add(await new FontFace(family, source, how).load());
}

/** Draws a page that stands in a `Sandbox`, and answers with what sends a message to the app around it. The app hears of an error in place of the page. */
export function seal(
	children: ReactNode,
	hear: (message: unknown) => void,
): (message: unknown) => void {
	document.body.style.backgroundColor = "transparent";
	document.body.append(clip);
	addEventListener("error", ({ error }) => {
		if (error && height < 0) failed();
	});
	addEventListener("keydown", (event) => {
		if (
			event.key === "Escape" &&
			!event.defaultPrevented &&
			!isComposing(event)
		)
			tell({ leaves: true });
	});
	const heard = (told: Told): void => {
		if ("look" in told) wear(told.look);
		else if ("faces" in told) void Promise.all(told.faces.map(load));
		else if ("glyph" in told) glyphCame(told.glyph, told.data);
		else if ("alive" in told) tell(told);
		else hear(told.say);
	};
	openLine(heard);
	sendToasts((sentence) => tell({ toast: sentence }));
	createRoot(inside).render(
		<Whole>
			<PortalContainer value={page}>
				<Suspense>
					<Drawn>{children}</Drawn>
				</Suspense>
			</PortalContainer>
		</Whole>,
	);
	return (say) => tell({ say });
}
