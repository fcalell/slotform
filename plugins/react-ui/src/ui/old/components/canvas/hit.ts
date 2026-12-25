import type { CanvasPoint } from "@slotform/ui-core/descriptors";
import type { FocusEvent } from "react";

export function isGround(element: Element, region: Element): boolean {
	return (
		region.contains(element) &&
		(element === region ||
			element.matches("[data-layer], [data-ground], [data-ground] *"))
	);
}

export function hit(
	point: CanvasPoint,
	region: Element,
): { node: string | null; ground: boolean } {
	const stack = document.elementsFromPoint(point.x, point.y);
	const port = stack.find(
		(element) =>
			region.contains(element) && element.matches('[data-port="in"]'),
	);
	const top = stack[0];
	return {
		node: port instanceof HTMLElement ? (port.dataset.node ?? null) : null,
		ground: top !== undefined && isGround(top, region),
	};
}

export const keyboardFocus =
	(id: string, pan: (id: string) => void) =>
	(event: FocusEvent<HTMLElement>): void => {
		if (event.currentTarget.matches(":focus-visible")) pan(id);
	};
