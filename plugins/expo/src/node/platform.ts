import { SlotformError } from "@slotform/cli/errors";

export const NATIVE_PLATFORMS = ["android", "ios"] as const;

export type NativePlatform = (typeof NATIVE_PLATFORMS)[number];

function isNative(value: unknown): value is NativePlatform {
	return NATIVE_PLATFORMS.some((p) => p === value);
}

export function nativePlatform(value: unknown): NativePlatform {
	if (isNative(value)) return value;
	throw new SlotformError(
		`--platform is android or ios, not ${String(value)}.`,
		"PLATFORM",
	);
}

export function easPlatform(value: unknown): NativePlatform | "all" {
	if (value === "all" || isNative(value)) return value;
	throw new SlotformError(
		`--platform is android, ios or all, not ${String(value)}.`,
		"PLATFORM",
	);
}
