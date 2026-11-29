export function pressStands(
	blocked: string | undefined,
	pressedUnder: string | undefined,
): boolean {
	return blocked !== undefined && pressedUnder === blocked;
}

export const ACT_TEXT = ["label", "blocked"] as const;
export type ActText = (typeof ACT_TEXT)[number];

export const OPTION_TEXT = ["label", "line", "blocked"] as const;
export type OptionText = (typeof OPTION_TEXT)[number];
