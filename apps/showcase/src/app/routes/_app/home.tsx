import { preload } from "@slotform/query/preload";
import { Pane } from "@slotform/react-ui/components/old/pane";
import { Section } from "@slotform/react-ui/components/old/section";
import { Composer, Thread } from "@slotform/react-ui/components/old/thread";
import { navigate } from "@slotform/react-ui/lib/navigate";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { api } from "../../lib/api.ts";
import { NAME, PLAN_USED } from "../../lib/assistant.ts";

export const Route = createFileRoute("/_app/home")({
	loader: ({ context }) => preload(context.queryClient, api.tasks.list.query()),
	component: Home,
});

const LATEST = [
	{
		id: "l1",
		author: "you" as const,
		body: "How much of the plan is used this month?",
	},
	{
		id: "l2",
		author: "other" as const,
		body: PLAN_USED,
	},
];

function Home() {
	const tasks = api.tasks.list.query();
	const [value, setValue] = useState("");
	const [reading, setReading] = useState<string | null>("production");
	const composer = {
		value,
		onChange: setValue,
		placeholder: "Ask about your deploys",
		onSend: () => navigate("/assistant"),
	};
	return (
		<Pane
			fill
			context={{
				label: "Reading context",
				value: reading,
				onChange: setReading,
				options: [
					{ value: "production", label: "Production" },
					{
						value: "preview",
						label: "Release 14 preview",
						chip: { family: "amber", label: "Preview" },
					},
				],
			}}
			foot={<Composer {...composer} />}
		>
			<Section
				title="Tasks"
				items={tasks.select((rows) =>
					rows.map((task) => ({
						key: task.id,
						title: task.title,
						facts: [task.meta],
					})),
				)}
				empty={{
					sentence: tasks.select(() => "No task is open."),
				}}
			/>
			<Section title="Latest">
				<Thread
					items={LATEST}
					message={{
						key: (turn) => turn.id,
						author: (turn) => turn.author,
						name: (turn) => NAME[turn.author],
						body: (turn) => turn.body,
					}}
				/>
			</Section>
		</Pane>
	);
}
