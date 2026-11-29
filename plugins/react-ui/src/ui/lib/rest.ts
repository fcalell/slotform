export const RECENT = 300;

let gone = Number.NEGATIVE_INFINITY;

export function hid(): void {
	gone = performance.now();
}

export function recently(): boolean {
	return performance.now() - gone < RECENT;
}
