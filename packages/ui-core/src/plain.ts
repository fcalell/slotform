export function isPlain(v: unknown): v is Record<string, unknown> {
	if (typeof v !== "object" || v === null) return false;
	const proto = Object.getPrototypeOf(v);
	return proto === Object.prototype || proto === null;
}

export const stable = (value: unknown): string =>
	JSON.stringify(value, (_, v: unknown) =>
		isPlain(v)
			? Object.fromEntries(
					Object.keys(v)
						.sort()
						.map((key) => [key, v[key]]),
				)
			: v,
	);
