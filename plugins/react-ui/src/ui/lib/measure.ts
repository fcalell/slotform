import type { PxWidth, Size, SpacingRole } from "@slotform/ui-core/tokens";

export function spacing(role: SpacingRole | Size): number {
	return Number.parseFloat(
		getComputedStyle(document.documentElement).getPropertyValue(
			`--spacing-${role}`,
		),
	);
}

export function textSize(
	role: "meta",
	node: Element = document.documentElement,
): number {
	return Number.parseFloat(
		getComputedStyle(node).getPropertyValue(`--text-${role}`),
	);
}

export function widthOf(role: PxWidth): number {
	return Number.parseFloat(
		getComputedStyle(document.documentElement).getPropertyValue(
			`--container-${role}`,
		),
	);
}
