/** One text per value, whatever order its keys were written in. */
export function canonical(value: unknown): string {
	if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
	if (value instanceof Date) return JSON.stringify(value);
	if (typeof value === "object" && value !== null) {
		const entries = Object.entries(value)
			.filter(([, child]) => child !== undefined)
			.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
		return `{${entries.map(([key, child]) => `${JSON.stringify(key)}:${canonical(child)}`).join(",")}}`;
	}
	return JSON.stringify(value) ?? "null";
}
