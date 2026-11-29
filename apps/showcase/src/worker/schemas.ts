import { z } from "@slotform/api/schema";
import { TONES } from "@slotform/ui-core/tokens";

export const status = z.enum(TONES);

export const region = z.enum(["fra", "iad", "sin"]);
