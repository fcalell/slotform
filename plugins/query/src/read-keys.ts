export const READ_KEYS = ["read", "pages", "window"] as const;
export type ReadKey = (typeof READ_KEYS)[number];
