const PHONE = 320;
const PHONE_WIDE = 390;
export const TABLET = 768;
export const DESKTOP = 1920;
export const WIDTHS = [PHONE, DESKTOP] as const;
export const ASKABLE_WIDTHS = [PHONE, PHONE_WIDE, TABLET, DESKTOP] as const;

export const HEIGHT = 800;

export const START_VIEWPORT = { width: DESKTOP, height: HEIGHT };

export const SHOT_MAX_HEIGHT = 16384;
