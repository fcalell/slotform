import type { RosterEntry } from "./shared.ts";
import { PRESS } from "./shared.ts";

export const galleryEntry: RosterEntry = {
	states: [...PRESS, "loading", "error"],
};

export const GALLERY = "flex flex-row flex-wrap items-start gap-gap";
export const GALLERY_TILE = "flex min-w-0 max-w-full flex-col gap-badge";
