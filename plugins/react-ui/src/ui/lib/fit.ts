import { BREAKPOINT_PX, type PxWidth } from "@slotform/ui-core/tokens";
import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import { widthOf } from "./measure.ts";

export const SPLIT_FLOOR = BREAKPOINT_PX.tablet;

export function useFits(floor: number = SPLIT_FLOOR) {
	const [node, ref] = useState<HTMLElement | null>(null);
	const [fits, setFits] = useState(true);
	useLayoutEffect(() => {
		if (!node) return;
		const measure = () => setFits(node.getBoundingClientRect().width >= floor);
		measure();
		const resize = new ResizeObserver(measure);
		resize.observe(node);
		return () => resize.disconnect();
	}, [node, floor]);
	return [fits, ref] as const;
}

export function useColumns(width: PxWidth) {
	const [node, ref] = useState<HTMLElement | null>(null);
	const [columns, setColumns] = useState(Number.POSITIVE_INFINITY);
	useLayoutEffect(() => {
		if (!node) return;
		const measure = () =>
			setColumns(
				Math.floor(node.getBoundingClientRect().width / widthOf(width)),
			);
		measure();
		const resize = new ResizeObserver(measure);
		resize.observe(node);
		return () => resize.disconnect();
	}, [node, width]);
	return [columns, ref] as const;
}

const viewport = (floor: number) => `(width >= ${floor}px)`;

function subscribe(floor: number) {
	return (emit: () => void) => {
		const query = matchMedia(viewport(floor));
		query.addEventListener("change", emit);
		return () => query.removeEventListener("change", emit);
	};
}

const subscribers = new Map<number, (emit: () => void) => () => void>();

export function useViewportFits(floor: number = SPLIT_FLOOR): boolean {
	let listen = subscribers.get(floor);
	if (!listen) {
		listen = subscribe(floor);
		subscribers.set(floor, listen);
	}
	return useSyncExternalStore(
		listen,
		() => matchMedia(viewport(floor)).matches,
		() => true,
	);
}
