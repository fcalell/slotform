import { BREAKPOINT_PX } from "@slotform/ui-core/tokens";

export const DESKTOP_MEDIA = `(pointer: fine) and (width >= ${BREAKPOINT_PX.tablet}px)`;
export const TOUCH_MEDIA = `not (${DESKTOP_MEDIA})`;

export const ROOM_SCOPE = '[data-density="room"]';
