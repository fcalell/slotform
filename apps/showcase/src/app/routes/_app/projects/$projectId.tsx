import { useMutation, useQuery } from "@slotform/query/tanstack-query";
import { Actions, Button } from "@slotform/react-ui/components/button";
import { TextBox } from "@slotform/react-ui/components/field";
import { TextSetting } from "@slotform/react-ui/components/form";
import { Pane } from "@slotform/react-ui/components/pane";
import { Note } from "@slotform/react-ui/components/row";
import { Segments } from "@slotform/react-ui/components/segments";
import { Form, Setting } from "@slotform/react-ui/components/setting";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Read } from "../../../components/read.tsx";
import { api } from "../../../lib/api.ts";
import { type Project, STAGE_OPTIONS, STAGES } from "../../../lib/projects.ts";

export const Route = createFileRoute("/_app/projects/$projectId")({
	component: Opened,
});

function useBack() {
	const navigate = Route.useNavigate();
	return { onBack: () => navigate({ to: "/projects" }), to: "Projects" };
}

function Opened() {
	const back = useBack();
	const { projectId } = Route.useParams();
	const project = api.projects.get.query({ id: projectId });
	const { status, data } = useQuery(project);
	if (status === "missing")
		return (
			<Pane back={back} name="Missing project">
				<Note icon="SearchX" title="This project does not exist">
					<p>It was deleted, or the address is wrong.</p>
				</Note>
			</Pane>
		);
	if (data === undefined)
		return (
			<Pane back={back} name="Project">
				<Read of={project} what="The project">
					{() => null}
				</Read>
			</Pane>
		);
	return <Record key={projectId} project={data} />;
}

function Record({ project }: { project: Project }) {
	const back = useBack();
	const save = useMutation(api.projects.save.mutation());
	const remove = useMutation(api.projects.remove.mutation());
	const [draft, setDraft] = useState<{ base: Project; content: Project }>();
	const base = draft?.base ?? project;
	const { id, revision } = base;
	const { name, about, stage } = draft?.content ?? project;
	const edit = (change: Partial<Pick<Project, "name" | "about" | "stage">>) =>
		setDraft((current) => ({
			base: current?.base ?? project,
			content: { ...(current?.content ?? project), ...change },
		}));
	const same =
		name === base.name && about === base.about && stage === base.stage;
	return (
		<Pane
			back={back}
			title={base.name}
			subtitle={STAGES[base.stage]}
			removal={{
				revision: project.revision,
				blocked:
					project.revision === revision
						? undefined
						: "The project changed. Open it again before deleting.",
				label: "Delete",
				line: "Remove it for good.",
				text: `"${base.name}" is deleted. This cannot be undone.`,
				act: {
					label: "Delete",
					onAct: async () => {
						await remove({ id, revision });
						await back.onBack();
					},
					done: "The project was deleted.",
				},
			}}
			foot={
				<Actions status={same ? undefined : "Not saved yet."}>
					<Button
						size="large"
						primary
						label="Save"
						blocked={
							same
								? "Nothing was changed."
								: name === ""
									? "Write a name first."
									: undefined
						}
						done="The project was saved."
						onAct={async () => {
							const saved = await save({ id, revision, name, about, stage });
							setDraft((current) => {
								if (!current || current.base.revision !== revision)
									return current;
								const { content } = current;
								if (
									name === content.name &&
									about === content.about &&
									stage === content.stage
								)
									return undefined;
								return { base: saved, content };
							});
						}}
					/>
				</Actions>
			}
		>
			<Form>
				<TextSetting
					label="Name"
					value={name}
					wrong={name === "" ? "A project needs a name." : undefined}
					onChange={(next) => edit({ name: next })}
				/>
				<Setting label="About">
					<TextBox
						live
						long
						value={about}
						onSave={(next) => edit({ about: next })}
					/>
				</Setting>
				<Setting label="Stage">
					<Segments
						label="Stage"
						options={STAGE_OPTIONS}
						value={stage}
						onChange={(next) => edit({ stage: next })}
					/>
				</Setting>
			</Form>
		</Pane>
	);
}
