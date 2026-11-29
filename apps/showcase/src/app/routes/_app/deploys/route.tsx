import { preload } from "@slotform/query/preload";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import { DeployList, deploysPage } from "../../../components/deploys.tsx";

export const Route = createFileRoute("/_app/deploys")({
	loader: ({ context }) => preload(context.queryClient, deploysPage()),
	component: DeploysPlace,
});

function DeploysPlace() {
	return (
		<>
			<DeployList />
			<Outlet />
		</>
	);
}
