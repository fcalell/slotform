import { preload } from "@slotform/query/preload";
import { Canvas } from "@slotform/react-ui/components/old/canvas";
import { Pane } from "@slotform/react-ui/components/old/pane";
import {
	createFileRoute,
	Outlet,
	useNavigate,
	useParams,
} from "@tanstack/react-router";
import { api } from "../../lib/api.ts";

export const Route = createFileRoute("/_app/flow")({
	loader: ({ context }) => preload(context.queryClient, api.flow.graph.query()),
	component: Flow,
});

const ICONS = { start: "Play", step: "Cog", end: "Flag" } as const;

const RUN = { nodes: ["start", "build"], edges: ["start-build"], at: "build" };

function Flow() {
	const graph = api.flow.graph.query();
	const { stepId } = useParams({ strict: false });
	const navigate = useNavigate();
	return (
		<>
			<Pane fill>
				<Canvas
					label="Push to production"
					nodes={graph.select((data) =>
						data.steps.map((each) => ({
							id: each.id,
							icon: ICONS[each.role],
							role: each.role,
							title: each.title,
							line: each.line,
							status: { tone: each.status },
						})),
					)}
					edges={graph.select((data) => data.links)}
					path={RUN}
					selected={stepId}
					onSelect={(id) =>
						navigate(
							id === null
								? { to: "/flow" }
								: { to: "/flow/$stepId", params: { stepId: id } },
						)
					}
				/>
			</Pane>
			<Outlet />
		</>
	);
}
