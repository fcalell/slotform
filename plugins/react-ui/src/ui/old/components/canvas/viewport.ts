import type { CanvasPoint } from "@slotform/ui-core/descriptors";
import { type Band, bandAt, edgeSpeed } from "@slotform/ui-core/drag";
import { createStore } from "@slotform/ui-core/store";
import { select } from "d3-selection";
import { type D3ZoomEvent, zoom, zoomIdentity } from "d3-zoom";
import {
	type RefObject,
	useEffect,
	useState,
	useSyncExternalStore,
} from "react";
import { travel } from "../../../lib/follow.ts";
import { spacing } from "../../../lib/measure.ts";
import type { Box } from "./geometry.ts";
import {
	autoPan,
	type Clearance,
	centreOf,
	clearOfStack,
	EXTENT,
	NO_CLEARANCE,
	PITCH,
	paneOf,
	shiftInto,
	standIn,
	type Transform,
	wheelPan,
	whole,
	ZOOM_TO_NODE,
	zoomAbout,
} from "./view.ts";

export interface EdgeDrag {
	point: CanvasPoint;
	follow: (point: CanvasPoint) => void;
}

export type About = (k: number) => Box | undefined;

export interface Viewport {
	get(): Transform;
	subscribe(listener: () => void): () => void;
	zoomIn(about?: About): void;
	zoomOut(about?: About): void;
	zoomTo(about: About): void;
	set(transform: Transform): void;
	go(transform: Transform): void;
	clearance(): Clearance;
	centreOn(box: Box, cards: readonly Box[], how: "set" | "go"): void;
	limit(lowest: number): void;
	moved(): boolean;
	settle(): void;
	size(): { width: number; height: number };
	screenToFlow(point: CanvasPoint): CanvasPoint;
	edge(drag: EdgeDrag | null): void;
}

const STEP = 1.2;
const MOST = Math.log2(STEP);
const LINE = 16;
export const DOT = 0.5;

const scaleOf = (event: WheelEvent): number => {
	if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) return 0.05;
	return event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? 1 : 0.002;
};

const pixels = (event: WheelEvent, page: number): number => {
	if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) return LINE;
	return event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? page : 1;
};

const pans = (event: MouseEvent | TouchEvent | WheelEvent): boolean => {
	if (event instanceof WheelEvent) return event.ctrlKey || event.metaKey;
	if (event.ctrlKey) return false;
	if (event instanceof MouseEvent && event.button) return false;
	return !(
		event.target instanceof Element && event.target.closest("[data-no-pan]")
	);
};

export function clearanceOf(element: HTMLElement | null): Clearance {
	if (!element) return NO_CLEARANCE;
	const pane = element.getBoundingClientRect();
	const pair = spacing("gap");
	const out = { left: 0, bottom: 0, stack: 0 };
	for (const part of element.querySelectorAll<HTMLElement>("[data-clear]")) {
		const box = part.getBoundingClientRect();
		if (part.dataset.clear === "left") {
			out.left = Math.max(out.left, box.right - pane.left + pair);
			out.stack = Math.max(out.stack, pane.bottom - box.top + pair);
		} else out.bottom = Math.max(out.bottom, pane.bottom - box.top + pair);
	}
	return out;
}

function make(region: RefObject<HTMLElement | null>) {
	const held = createStore<Transform>({ x: 0, y: 0, k: 1 });
	let layer: HTMLElement | null = null;
	let pattern: SVGPatternElement | null = null;
	let moved = false;

	const apply = (to: Transform) => {
		const next = { x: to.x, y: to.y, k: to.k };
		const { x, y, k } = next;
		if (layer) layer.style.transform = `translate(${x}px, ${y}px) scale(${k})`;
		if (pattern) {
			const pitch = PITCH * k;
			pattern.setAttribute("x", String(x));
			pattern.setAttribute("y", String(y));
			pattern.setAttribute("width", String(pitch));
			pattern.setAttribute("height", String(pitch));
			const dot = pattern.firstElementChild;
			dot?.setAttribute("cx", String(Math.floor(x + pitch / 2) + 0.5 - x));
			dot?.setAttribute("cy", String(Math.floor(y + pitch / 2) + 0.5 - y));
			dot?.setAttribute("r", String(DOT * k));
		}
		held.set(next);
	};

	const behaviour = zoom<HTMLElement, unknown>()
		.scaleExtent([...EXTENT])
		.filter(pans)
		.wheelDelta((event: WheelEvent) => {
			const raw =
				-event.deltaY *
				scaleOf(event) *
				(event.ctrlKey || event.metaKey ? 10 : 1);
			return Math.max(-MOST, Math.min(MOST, raw));
		})
		.on("zoom", (event: D3ZoomEvent<HTMLElement, unknown>) => {
			if (event.sourceEvent) moved = true;
			apply(event.transform);
		});

	const on = () => {
		const element = region.current;
		return element ? select(element) : null;
	};
	const pane = () => ({
		width: region.current?.clientWidth ?? 0,
		height: region.current?.clientHeight ?? 0,
	});
	const middle = (): CanvasPoint => {
		const size = pane();
		return { x: size.width / 2, y: size.height / 2 };
	};

	let travelling = () => {};
	let heading: Transform | null = null;
	const stop = () => {
		travelling();
		travelling = () => {};
		heading = null;
		placeWins(false);
	};
	const base = (): Transform => heading ?? held.get();
	const placeWins = (wins: boolean) =>
		region.current?.toggleAttribute("data-place-wins", wins);

	const zoomTo = (target: number, about?: About) => {
		const [low, high] = behaviour.scaleExtent();
		const k = Math.min(high, Math.max(low, target));
		moved = true;
		const from = about?.(base().k);
		const to = about?.(k);
		if (!from || !to) {
			viewport.go(zoomAbout(base(), middle(), k));
			return;
		}
		const at = paneOf(centreOf(from), base());
		const centre = centreOf(to);
		const zoomed = { k, x: at.x - centre.x * k, y: at.y - centre.y * k };
		const inset = spacing("page");
		const size = pane();
		const into = shiftInto(to, zoomed, size, inset);
		viewport.go(
			clearOfStack(to, into, size, inset, clearanceOf(region.current)),
		);
	};

	const land = (transform: Transform) => {
		const [low, high] = behaviour.scaleExtent();
		const { x, y, k } = whole(transform);
		const selection = on();
		if (selection)
			behaviour.transform(
				selection,
				zoomIdentity.translate(x, y).scale(Math.min(high, Math.max(low, k))),
			);
	};

	let dragged: EdgeDrag | null = null;
	let frame = 0;
	let band: Band | undefined;
	const step = (now: number) => {
		frame = 0;
		const element = region.current;
		const rect = element?.getBoundingClientRect();
		const depth =
			dragged &&
			rect &&
			autoPan(
				{ x: dragged.point.x - rect.left, y: dragged.point.y - rect.top },
				rect,
			);
		if (!dragged || !element || !depth || (depth.x === 0 && depth.y === 0)) {
			band = undefined;
			return;
		}
		const side = Math.sign(depth.x) * 3 + Math.sign(depth.y);
		const { band: next, elapsed, since } = bandAt(band, element, side, now);
		band = next;
		stop();
		moved = true;
		const { k } = held.get();
		behaviour.translateBy(
			select(element),
			edgeSpeed(depth.x, elapsed, since) / k,
			edgeSpeed(depth.y, elapsed, since) / k,
		);
		frame = requestAnimationFrame(step);
		dragged.follow(dragged.point);
	};

	const viewport: Viewport = {
		get: held.get,
		subscribe: held.subscribe,
		zoomIn: (about) => zoomTo(base().k * STEP, about),
		zoomOut: (about) => zoomTo(base().k / STEP, about),
		zoomTo: (about) => zoomTo(ZOOM_TO_NODE, about),
		set(transform) {
			stop();
			land(transform);
		},
		go(transform) {
			stop();
			const [low, high] = behaviour.scaleExtent();
			const { x, y, k } = whole(transform);
			const to = { x, y, k: Math.min(high, Math.max(low, k)) };
			heading = to;
			travelling = travel(held.get(), to, (view) => {
				land(view);
				if (view === to) heading = null;
			});
		},
		clearance: () => clearanceOf(region.current),
		moved: () => moved,
		settle() {
			moved = false;
		},
		size: pane,
		centreOn(box, cards, how) {
			const size = pane();
			const inset = spacing("page");
			const clear = clearanceOf(region.current);
			const from = base();
			const to = standIn(box, from, size, inset, clear, cards);
			if (to.view !== from) viewport[how](to.view);
			placeWins(to.placeWins);
		},
		limit(lowest) {
			behaviour.scaleExtent([lowest, EXTENT[1]]);
			const { k } = held.get();
			if (k < lowest) {
				viewport.set(zoomAbout(base(), middle(), Math.min(EXTENT[1], lowest)));
			}
		},
		screenToFlow(point) {
			const rect = region.current?.getBoundingClientRect();
			const { x, y, k } = held.get();
			return {
				x: (point.x - (rect?.left ?? 0) - x) / k,
				y: (point.y - (rect?.top ?? 0) - y) / k,
			};
		},
		edge(drag) {
			if (!drag || !dragged) band = undefined;
			dragged = drag;
			if (!frame) frame = requestAnimationFrame(step);
		},
	};

	const mount = () => {
		const element = region.current;
		if (!element) return;
		layer = element.querySelector<HTMLElement>("[data-layer]");
		pattern = element.querySelector<SVGPatternElement>("[data-grid]");
		if (layer) layer.style.transformOrigin = "0 0";
		const selection = select(element);
		selection.call(behaviour).on("dblclick.zoom", null);
		const wheel = (event: WheelEvent) => {
			if (event.ctrlKey || event.metaKey) return;
			event.preventDefault();
			moved = true;
			const unit = pixels(event, element.clientHeight);
			const by = wheelPan(event);
			behaviour.translateBy(
				selection,
				(-by.x * unit) / held.get().k,
				(-by.y * unit) / held.get().k,
			);
		};
		element.addEventListener("wheel", wheel, { passive: false });
		const take = (event: Event) => {
			if (
				event.type !== "wheel" &&
				event.target instanceof Element &&
				event.target.closest("[data-no-pan]")
			)
				return;
			stop();
		};
		const TAKEN = ["pointerdown", "touchstart", "wheel"] as const;
		for (const type of TAKEN)
			element.addEventListener(type, take, { capture: true, passive: true });
		apply(held.get());
		return () => {
			stop();
			selection.on(".zoom", null);
			element.removeEventListener("wheel", wheel);
			for (const type of TAKEN)
				element.removeEventListener(type, take, { capture: true });
		};
	};

	return { viewport, mount };
}

export function useViewport(region: RefObject<HTMLElement | null>): Viewport {
	const [{ viewport, mount }] = useState(() => make(region));
	useEffect(mount, [mount]);
	return viewport;
}

export function useViewportValue<T>(
	viewport: Viewport,
	select: (transform: Transform) => T,
): T {
	return useSyncExternalStore(viewport.subscribe, () => select(viewport.get()));
}
