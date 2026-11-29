export function arrivals(
	known: ReadonlySet<string> | undefined,
	keys: readonly string[],
): ReadonlySet<string> {
	if (known === undefined) return new Set();
	return new Set(keys.filter((key) => !known.has(key)));
}
