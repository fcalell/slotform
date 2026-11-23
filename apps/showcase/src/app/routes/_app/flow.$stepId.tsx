import { preload } from "@slotform/query/preload";
import { Pane } from "@slotform/react-ui/components/pane";
import { createFileRoute } from "@tanstack/react-router";
import { orpc } from "../../lib/api.ts";

export const Route = createFileRoute("/_app/flow/$stepId")({
	loader: ({ context }) => preload(context.queryClient, orpc.flow.graph.read()),
	component: Step,
});

// The step chosen on the canvas, opened beside it.
function Step() {
	const { stepId } = Route.useParams();
	const graph = orpc.flow.graph.read();
	const step = graph.at((data) =>
		data.steps.find((each) => each.id === stepId),
	);
	return (
		<Pane
			read={graph}
			noun="step"
			title={step.at((each) => each?.title ?? "")}
			record={{
				overline: ["Push to production"],
				description: step.at((each) => each?.line ?? ""),
			}}
		/>
	);
}
