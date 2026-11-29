import { aim, landed } from "./aim.ts";
import { hiddenHeight, READ_BUSY } from "./page.ts";

(globalThis as { __slotformScreens?: unknown }).__slotformScreens = {
	READ_BUSY,
	aim,
	landed,
	hiddenHeight,
};
