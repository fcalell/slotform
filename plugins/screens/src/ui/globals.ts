import type { PreviewGlobal } from "../types.ts";

export function globalTypes(globals: PreviewGlobal[]) {
	return Object.fromEntries(
		globals.map((g) => [
			g.name,
			{
				description: g.title,
				toolbar: {
					title: g.title,
					items: g.values,
					dynamicTitle: true,
				},
			},
		]),
	);
}

export function initialGlobals(
	globals: PreviewGlobal[],
): Record<string, string> {
	return Object.fromEntries(globals.map((g) => [g.name, g.default]));
}

export function applyGlobals(
	root: Element,
	globals: PreviewGlobal[],
	chosen: Record<string, unknown>,
): void {
	for (const g of globals) {
		const value = String(chosen[g.name] ?? g.default);
		for (const [name, className] of Object.entries(g.apply.classes)) {
			root.classList.toggle(className, value === name);
		}
	}
}
