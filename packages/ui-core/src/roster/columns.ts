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
			board: "gap-stack px-page",
			half: "gap-section",
		},
	},
	defaultVariants: { fit: "board" },
});
export const columns = cva(COLUMNS.base, COLUMNS);

export type ColumnsFit = keyof (typeof COLUMNS)["variants"]["fit"];
