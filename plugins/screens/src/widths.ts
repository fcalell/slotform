import { BREAKPOINT_PX } from "@slotform/ui-core/tokens";

const PHONE = 320;
const PHONE_WIDE = 390;
export const DESKTOP = 1920;
export const WIDTHS = [PHONE, DESKTOP] as const;
export const ASKABLE_WIDTHS = [
	PHONE,
	PHONE_WIDE,
	BREAKPOINT_PX.tablet,
	DESKTOP,
] as const;

export const HEIGHT = 800;

export const START_VIEWPORT = { width: DESKTOP, height: HEIGHT };

export const SHOT_MAX_HEIGHT = 16384;
