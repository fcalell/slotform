import { preload } from "@slotform/query/preload";
import { Pane } from "@slotform/react-ui/components/old/pane";
import { createFileRoute } from "@tanstack/react-router";
import { api } from "../../lib/api.ts";

export const Route = createFileRoute("/_app/flow/$stepId")({
	loader: ({ context }) => preload(context.queryClient, api.flow.graph.query()),
	component: Step,
});

function Step() {
	const { stepId } = Route.useParams();
	const graph = api.flow.graph.query();
	const step = graph.select((data) =>
		data.steps.find((each) => each.id === stepId),
	);
	return (
		<Pane
			read={graph}
			noun="step"
			title={step.select((each) => each?.title ?? "")}
			record={{
				description: step.select((each) => each?.line ?? ""),
			}}
		/>
	);
}
