import { preload } from "@slotform/query/preload";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import { filesRead, logRead } from "../../../../components/deploy-changes.tsx";
import { DeployRecord, deployRead } from "../../../../components/deploys.tsx";

export const Route = createFileRoute("/_app/deploys/$deployId")({
	loader: ({ context, params }) =>
		preload(
			context.queryClient,
			deployRead(params.deployId),
			filesRead(params.deployId),
			logRead(params.deployId),
		),
	validateSearch: (search: Record<string, unknown>) => ({
		file: typeof search.file === "string" ? search.file : undefined,
	}),
	component: OpenDeploy,
});

function OpenDeploy() {
	const { deployId } = Route.useParams();
	const { file } = Route.useSearch();
	return (
		<DeployRecord key={deployId} deployId={deployId} file={file}>
			<Outlet />
		</DeployRecord>
	);
}
