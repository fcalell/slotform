export const READ_KEYS = ["read", "pages", "window"] as const;
export type ReadKey = (typeof READ_KEYS)[number];

export const isNode = (value: unknown): value is object =>
	value !== null && (typeof value === "object" || typeof value === "function");
