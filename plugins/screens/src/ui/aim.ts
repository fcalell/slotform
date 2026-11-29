import { ariaName, squash } from "./name.ts";

type Rect = Pick<DOMRectReadOnly, "left" | "right" | "top" | "bottom">;

const CONTROLS =
	"button, a[href], summary, input:not([type=hidden]), select, textarea, [role], [tabindex]";

const words = (text: string | null | undefined): string =>
	squash(text).toLowerCase();

function nameOf(element: HTMLElement): string {
	return words(
		ariaName(element) ||
			// biome-ignore lint/performance/useDomNodeTextContent: the text a viewer sees, which CSS and hidden elements change; textContent is not it
			element.innerText ||
			element.getAttribute("title"),
	);
}

export interface ControlPoint {
	x: number;
	y: number;
	label: string;
	cover: string | null;
}

const middle = (rect: Rect) => ({
	x: (rect.left + rect.right) / 2,
	y: (rect.top + rect.bottom) / 2,
});

function pressPoint(
	box: Rect,
	rects: Iterable<Rect>,
	width: number,
	height: number,
): { x: number; y: number } {
	for (const rect of rects) {
		const seen = {
			left: Math.max(rect.left, 0),
			top: Math.max(rect.top, 0),
			right: Math.min(rect.right, width),
			bottom: Math.min(rect.bottom, height),
		};
		const area =
			Math.max(seen.right - seen.left, 0) * Math.max(seen.bottom - seen.top, 0);
		if (area > 0.99) return middle(seen);
	}
	return middle(box);
}

function coverAt(element: Element, x: number, y: number): string | null {
	const hit = document.elementFromPoint(x, y);
	if (hit && (element.contains(hit) || hit.contains(element))) return null;
	return hit
		? `${hit.tagName.toLowerCase()}.${(hit.getAttribute("class") ?? "").slice(0, 40)}`
		: "nothing";
}

const PRESS_EVENTS = [
	"pointerdown",
	"pointerup",
	"mousedown",
	"mouseup",
	"click",
	"touchstart",
	"touchend",
];

interface Armed {
	listener: (event: Event) => void;
	cover: string | null | undefined;
}

let armed: Armed | undefined;

export function aim(
	text: string,
	align: ScrollLogicalPosition,
): ControlPoint | null {
	landed();
	const want = words(text);
	const matches = [...document.querySelectorAll<HTMLElement>(CONTROLS)].filter(
		(element) => {
			const box = element.getBoundingClientRect();
			return (
				box.width > 0 &&
				box.height > 0 &&
				getComputedStyle(element).visibility !== "hidden" &&
				!("disabled" in element && element.disabled) &&
				// biome-ignore lint/performance/useDomNodeTextContent: the text a viewer sees, which CSS and hidden elements change; textContent is not it
				(nameOf(element) === want || words(element.innerText) === want)
			);
		},
	);
	const element = matches.find(
		(candidate) =>
			!matches.some((m) => m !== candidate && candidate.contains(m)),
	);
	if (!element) return null;
	element.scrollIntoView({ block: align, inline: align, behavior: "instant" });
	const { x, y } = pressPoint(
		element.getBoundingClientRect(),
		element.getClientRects(),
		window.innerWidth,
		window.innerHeight,
	);
	const cover = coverAt(element, x, y);
	if (cover === null) {
		const press: Armed = {
			cover: undefined,
			listener(event) {
				if (!event.isTrusted) return;
				if (press.cover === undefined)
					press.cover =
						event instanceof PointerEvent
							? coverAt(element, event.clientX, event.clientY)
							: `${event.type} with no pointer event before it`;
				if (press.cover === null) return;
				event.preventDefault();
				event.stopImmediatePropagation();
			},
		};
		for (const type of PRESS_EVENTS)
			window.addEventListener(type, press.listener, {
				capture: true,
				passive: false,
			});
		armed = press;
	}
	return { x, y, label: nameOf(element), cover };
}

export function landed(): string | null {
	const press = armed;
	armed = undefined;
	if (!press) return null;
	for (const type of PRESS_EVENTS)
		window.removeEventListener(type, press.listener, true);
	return press.cover ?? null;
}
