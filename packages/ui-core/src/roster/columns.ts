import type { RosterEntry } from "./shared.ts";
import { build, matrix } from "./shared.ts";

export const columnsEntry: RosterEntry = {
	props: ["fit", "children"],
	draws: ["COLUMNS"],
	states: ["rest"],
	motion: [],
	owns: { spacing: ["stack", "page", "section"], sizes: ["column"] },
};

export const COLUMNS = matrix({
	base: "",
	variants: {
		fit: {
			board: "gap-stack px-page",
			half: "gap-section",
		},
	},
	defaultVariants: { fit: "board" },
});

export const columns = build(COLUMNS);

export type ColumnsFit = keyof (typeof COLUMNS)["variants"]["fit"];
