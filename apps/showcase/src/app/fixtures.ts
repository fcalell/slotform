import { refuse } from "@slotform/api/operation";
import { defineFixtures } from "@slotform/screens/fixtures";
import type { AppRouter } from "../../.slotform/worker";
import type { Project } from "./lib/stages.ts";

const PROJECTS: Project[] = [
	{
		id: "website",
		name: "Website",
		about: "The new site, with the shop and the opening hours.",
		stage: "active",
		changedAt: new Date("2026-05-13T09:00:00.000Z"),
	},
	{
		id: "handbook",
		name: "Handbook",
		about: "How each machine in the workshop is used.",
		stage: "active",
		changedAt: new Date("2026-05-12T09:00:00.000Z"),
	},
	{
		id: "move",
		name: "Move to the new office",
		about: "",
		stage: "planned",
		changedAt: new Date("2026-05-04T09:00:00.000Z"),
	},
	{
		id: "report",
		name: "Yearly report",
		about: "The numbers of last year, for the members.",
		stage: "done",
		changedAt: new Date("2026-03-02T09:00:00.000Z"),
	},
];

export default defineFixtures<AppRouter>(
	{
		projects: {
			list: () => PROJECTS,
			get: ({ id }) => {
				const found = PROJECTS.find((project) => project.id === id);
				if (!found)
					throw refuse("The project does not exist.", { reason: "missing" });
				return found;
			},
			create: () => ({ id: "website" }),
			save: () => null,
			remove: () => null,
		},
	},
	{ projectId: "website" },
);
