import { Component, type ReactNode, Suspense, useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import { glyphCame } from "./glyphs/asked.ts";
import { PortalContainer } from "./portal.ts";
import {
	type Face,
	openLine,
	type SealedLook,
	type Told,
	tell,
} from "./sealed-line.ts";
import { sendToasts } from "./toasts-out.ts";

const OVER = "[role=menu],[role=listbox],[role=dialog],[role=alertdialog]";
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

function below(over: Element): number {
	const { bottom, height } = over.getBoundingClientRect();
	if (!over.closest("[data-base-ui-portal]")) return bottom + ROOM;
	const opener = page.querySelector("[data-popup-open]");
	const from = opener?.getBoundingClientRect().bottom ?? ROOM;
	return from + height + ROOM;
}

function measure(): void {
	const over = [...page.querySelectorAll(OVER)].map(below);
	const next = Math.ceil(Math.max(inside.offsetHeight, ...over));
	if (next === height) return;
	height = next;
	tell({ height });
}

function Drawn({ children }: { children: ReactNode }) {
	useLayoutEffect(() => {
		measure();
		const sizes = new ResizeObserver(measure);
		sizes.observe(inside);
		const changes = new MutationObserver(measure);
		changes.observe(page, { childList: true, subtree: true });
		return () => {
			sizes.disconnect();
			changes.disconnect();
		};
	}, []);
	return children;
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
	addEventListener("keydown", ({ key, defaultPrevented }) => {
		if (key === "Escape" && !defaultPrevented) tell({ leaves: true });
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
