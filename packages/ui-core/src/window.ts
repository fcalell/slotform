export const VIRTUAL_FROM = 50;

export function reachesEnd(last: number, count: number): boolean {
	return count >= VIRTUAL_FROM && last >= count - 1;
}
