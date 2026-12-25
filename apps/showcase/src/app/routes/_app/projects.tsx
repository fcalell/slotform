import { preload } from "@slotform/query/preload";
import { Columns } from "@slotform/react-ui/components/old/columns";
import { Pane } from "@slotform/react-ui/components/old/pane";
import { Section } from "@slotform/react-ui/components/old/section";
import { createFileRoute } from "@tanstack/react-router";
import { act } from "../../lib/act.ts";
import { api } from "../../lib/api.ts";

export const Route = createFileRoute("/_app/projects")({
	loader: ({ context }) =>
		preload(context.queryClient, ...STAGES.map((one) => projectsOf(one.stage))),
	component: Projects,
});

const STAGES = [
	{ stage: "building", title: "Building" },
	{ stage: "preview", title: "Preview" },
	{ stage: "production", title: "Production" },
] as const;

const projectsOf = (stage: (typeof STAGES)[number]["stage"]) =>
	api.projects.list.query({ stage });

function Stage(props: { stage: (typeof STAGES)[number] }) {
	const { stage, title } = props.stage;
	const projects = projectsOf(stage);
	return (
		<Section
			title={title}
			items={projects.select((rows) =>
				rows.map((project) => ({
					key: project.name,
					leading: { icon: "Folder" as const },
					title: project.name,
					facts: project.meta.split(" · "),
					trailing: { age: project.age },
					href: `#${project.name}`,
				})),
			)}
			empty={{ sentence: `No project is in ${title}.` }}
		/>
	);
}

function Projects() {
	return (
		<Pane
			acts={[
				{
					key: "new",
					primary: true,
					icon: "Plus",
					label: "New project",
					onAct: act,
				},
			]}
		>
			<Columns>
				{STAGES.map((stage) => (
					<Stage key={stage.stage} stage={stage} />
				))}
			</Columns>
		</Pane>
	);
}
