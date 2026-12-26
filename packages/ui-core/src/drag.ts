/** A list with the entry at `from` moved to `to`, the others keeping their order. */
export function moveEntry<T>(
	list: readonly T[],
	from: number,
	to: number,
): T[] {
	const next = [...list];
	const [entry] = next.splice(from, 1);
	next.splice(to, 0, entry as T);
	return next;
}
