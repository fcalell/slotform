export function wordCount(value: string): number {
	return value.split(/\s+/).filter(Boolean).length;
}

export const STATES = {
	true: "checked",
	false: "unchecked",
	mixed: "mixed",
} as const;
