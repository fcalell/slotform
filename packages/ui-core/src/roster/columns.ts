import { cva } from "class-variance-authority";
import type { RosterEntry } from "./shared.ts";
import { matrix } from "./shared.ts";

export const columnsEntry: RosterEntry = {
	states: ["rest"],
};

const COLUMNS = matrix({
	base: "",
	variants: {
		fit: {
			board:
				"gap-stack px-page flex items-start overflow-x-auto -mx-page *:w-(--container-column) *:max-w-full *:shrink-0 focus-visible:-outline-offset-2",
			half: "gap-section flex flex-col page-desktop:flex-row page-desktop:items-start page-desktop:*:grow page-desktop:*:basis-0",
		},
	},
	defaultVariants: { fit: "board" },
});
export const columns = cva(COLUMNS.base, COLUMNS);

export type ColumnsFit = keyof (typeof COLUMNS)["variants"]["fit"];
