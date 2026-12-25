import { useMutation } from "@slotform/query/tanstack-query";
import { Pane } from "@slotform/react-ui/components/old/pane";
import { Section } from "@slotform/react-ui/components/old/section";
import { select } from "@slotform/ui-core/read";
import { createFileRoute } from "@tanstack/react-router";
import { api } from "../../lib/api.ts";

export const Route = createFileRoute("/_app/sprints")({
	component: Sprints,
});

function Sprints() {
	const tasks = api.sprints.tasks.query();
	const bands = api.sprints.bands.query();
	const owners = api.sprints.owners.query();
	const assign = useMutation(api.sprints.assign.mutation());
	return (
		<Pane read={tasks}>
			<Section
				title="Tasks"
				description="Filed by sprint."
				items={tasks.select((rows) =>
					rows.map((task) => ({
						key: task.id,
						title: task.title,
						facts: [task.area],
						group: task.sprint,
						pick: {
							label: `Owner of ${task.title}`,
							options: owners.select((all) => all),
							value: task.owner ?? undefined,
							onChange: (owner: string) => assign({ id: task.id, owner }),
						},
					})),
				)}
				groups={bands.select((all) => all)}
				empty={{ sentence: "No task in a sprint yet." }}
			/>
			<Section
				title="Assigned"
				description="Who each task is with."
				items={select([tasks, owners], (rows, all) =>
					rows.map((task) => ({
						key: task.id,
						title: task.title,
						facts: [
							all.find((owner) => owner.value === task.owner)?.label ??
								"Nobody",
						],
					})),
				)}
				empty={{ sentence: "No task is assigned." }}
			/>
		</Pane>
	);
}
