import type { AppRouter } from "../../../.slotform/worker";

export type Project = AppRouter["projects"]["get"]["__output"];

export const STAGES = {
	planned: "Planned",
	active: "Active",
	done: "Done",
} as const satisfies Record<Project["stage"], string>;

export const STAGE_OPTIONS = Object.entries(STAGES).map(([value, label]) => ({
	value: value as Project["stage"],
	label,
}));
