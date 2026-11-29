import { preload } from "@slotform/query/preload";
import { Canvas } from "@slotform/react-ui/components/canvas";
import { Pane } from "@slotform/react-ui/components/pane";
import {
	createFileRoute,
	Outlet,
	useNavigate,
	useParams,
} from "@tanstack/react-router";
import { orpc } from "../../lib/api.ts";

export const Route = createFileRoute("/_app/flow")({
	loader: ({ context }) => preload(context.queryClient, orpc.flow.graph.read()),
	component: Flow,
});

const ICONS = { start: "Play", step: "Cog", end: "Flag" } as const;

const RUN = { nodes: ["start", "build"], edges: ["start-build"], at: "build" };

function Flow() {
	const graph = orpc.flow.graph.read();
	const { stepId } = useParams({ strict: false });
	const navigate = useNavigate();
	return (
		<>
			<Pane fill>
				<Canvas
					label="Push to production"
					nodes={graph.at((data) =>
						data.steps.map((each) => ({
							id: each.id,
							icon: ICONS[each.role],
							role: each.role,
							title: each.title,
							line: each.line,
							status: { tone: each.status },
						})),
					)}
					edges={graph.at((data) => data.links)}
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
