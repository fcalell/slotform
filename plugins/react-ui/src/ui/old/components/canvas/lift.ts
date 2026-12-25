import type { CanvasPoint } from "@slotform/ui-core/descriptors";
import { DRAG_DELAY, DRAG_DELAY_SLOP } from "@slotform/ui-core/drag";
import {
	type MouseEvent,
	type PointerEvent,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import type { Viewport } from "./viewport.ts";

export function heldAt(
	viewport: Viewport,
	point: CanvasPoint,
	grab: CanvasPoint,
): CanvasPoint {
	const at = viewport.screenToFlow(point);
	return { x: at.x - grab.x, y: at.y - grab.y };
}

interface Lift {
	lifted: boolean;
	bind: {
		onPointerDown: (event: PointerEvent<HTMLElement>) => void;
		onPointerMove: (event: PointerEvent<HTMLElement>) => void;
		onPointerUp: (event: PointerEvent<HTMLElement>) => void;
		onPointerCancel: (event: PointerEvent<HTMLElement>) => void;
		onClickCapture: (event: MouseEvent) => void;
		onContextMenu: (event: MouseEvent) => void;
	};
}

interface Press {
	pointer: number;
	target: HTMLElement;
	from: CanvasPoint;
	now: CanvasPoint;
	moved: boolean;
	timer: number | undefined;
	due: number;
	hold: { grab: CanvasPoint } | null;
	point: CanvasPoint;
	dropped: boolean;
	other: (event: globalThis.PointerEvent) => void;
}

const starve = (event: Event) => event.stopPropagation();
const STARVED = ["touchmove", "touchstart"] as const;

function starving(on: boolean) {
	for (const type of STARVED) {
		if (on) document.addEventListener(type, starve, true);
		else document.removeEventListener(type, starve, true);
	}
}

function unhook(state: Press) {
	window.clearTimeout(state.timer);
	document.removeEventListener("pointerdown", state.other, true);
	if (state.hold) starving(false);
}

export const client = (event: {
	clientX: number;
	clientY: number;
}): CanvasPoint => ({
	x: event.clientX,
	y: event.clientY,
});

export function useLift(args: {
	id: string;
	enabled: boolean;
	viewport: Viewport;
	at: (id: string, point: CanvasPoint | null) => void;
	drop: (id: string, point: CanvasPoint) => void;
	place: () => CanvasPoint;
}): Lift {
	const [lifted, setLifted] = useState(false);
	const press = useRef<Press | null>(null);
	const armed = useRef(false);
	const latest = useRef(args);
	useLayoutEffect(() => {
		latest.current = args;
	});

	const unhold = () => {
		latest.current.viewport.edge(null);
		setLifted(false);
	};
	const finish = (state: Press) => {
		unhook(state);
		press.current = null;
		unhold();
	};
	const settle = (state: Press, point: CanvasPoint) => {
		if (!state.hold || state.dropped) return;
		state.dropped = true;
		latest.current.drop(latest.current.id, point);
		unhold();
	};
	const follow = (state: Press, point: CanvasPoint) => {
		if (!state.hold || state.dropped) return;
		const { id, at, viewport } = latest.current;
		state.point = heldAt(viewport, point, state.hold.grab);
		at(id, state.point);
	};

	const unlift = (state: Press) => {
		if (!state.hold || state.dropped) return;
		state.target.releasePointerCapture(state.pointer);
		starving(false);
		latest.current.at(latest.current.id, null);
		state.hold = null;
		unhold();
	};

	const down = (event: PointerEvent<HTMLElement>) => {
		if (event.pointerType === "mouse" || event.button !== 0 || press.current)
			return;
		armed.current = false;
		const state: Press = {
			pointer: event.pointerId,
			target: event.currentTarget,
			from: client(event),
			now: client(event),
			moved: false,
			timer: undefined,
			due: event.timeStamp + DRAG_DELAY,
			hold: null,
			point: client(event),
			dropped: false,
			other: (landing) => {
				if (landing.pointerId === state.pointer) return;
				if (landing.timeStamp < state.due) unlift(state);
				state.moved = true;
				window.clearTimeout(state.timer);
				settle(state, state.point);
			},
		};
		press.current = state;
		if (!latest.current.enabled) return;
		document.addEventListener("pointerdown", state.other, true);
		state.timer = window.setTimeout(() => {
			const { id, at, place, viewport } = latest.current;
			const start = place();
			const taken = viewport.screenToFlow(state.now);
			state.hold = { grab: { x: taken.x - start.x, y: taken.y - start.y } };
			state.point = start;
			state.target.setPointerCapture(state.pointer);
			starving(true);
			at(id, start);
			setLifted(true);
		}, DRAG_DELAY);
	};

	const move = (event: PointerEvent<HTMLElement>) => {
		const state = press.current;
		if (!state || event.pointerId !== state.pointer) return;
		const point = client(event);
		if (
			event.timeStamp < state.due &&
			Math.hypot(point.x - state.from.x, point.y - state.from.y) >
				DRAG_DELAY_SLOP
		)
			unlift(state);
		if (state.hold) {
			if (state.dropped) return;
			follow(state, point);
			latest.current.viewport.edge({
				point,
				follow: (again) => follow(state, again),
			});
			return;
		}
		state.now = point;
		if (
			Math.hypot(point.x - state.from.x, point.y - state.from.y) >
			DRAG_DELAY_SLOP
		) {
			state.moved = true;
			window.clearTimeout(state.timer);
		}
	};

	const up = (event: PointerEvent<HTMLElement>) => {
		const state = press.current;
		if (!state || event.pointerId !== state.pointer) return;
		if (state.hold && !state.dropped)
			settle(
				state,
				heldAt(latest.current.viewport, client(event), state.hold.grab),
			);
		armed.current = state.moved || state.hold !== null;
		finish(state);
	};

	const cancel = (event: PointerEvent<HTMLElement>) => {
		const state = press.current;
		if (!state || event.pointerId !== state.pointer) return;
		if (state.hold && !state.dropped)
			latest.current.at(latest.current.id, null);
		armed.current = true;
		finish(state);
	};

	useEffect(
		() => () => {
			const state = press.current;
			if (state) unhook(state);
		},
		[],
	);

	return {
		lifted,
		bind: {
			onPointerDown: down,
			onPointerMove: move,
			onPointerUp: up,
			onPointerCancel: cancel,
			onClickCapture: (event) => {
				if (!armed.current || event.detail === 0) return;
				armed.current = false;
				event.stopPropagation();
				event.preventDefault();
			},
			onContextMenu: (event) => {
				if (press.current) event.preventDefault();
			},
		},
	};
}
