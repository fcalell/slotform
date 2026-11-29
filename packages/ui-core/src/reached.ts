import type { WindowState } from "./read.ts";

export function reached(state: WindowState): number {
	let page = 0;
	while (state.pages[page] !== undefined) page++;
	return page;
}
