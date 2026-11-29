export function record<K extends string, V>(
	keys: readonly K[],
	value: (key: K) => V,
): Record<K, V> {
	const out = {} as Record<K, V>;
	for (const key of keys) out[key] = value(key);
	return out;
}
