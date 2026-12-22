import type { RosterEntry } from "./shared.ts";

export const columnsEntry: RosterEntry = {
	states: ["rest"],
};

export const COLUMNS =
	"gap-section flex flex-col page-desktop:flex-row page-desktop:flex-wrap page-desktop:items-start page-desktop:*:grow page-desktop:*:basis-[calc((100%-var(--spacing-section))/2)]";
