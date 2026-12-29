import { useQuery, useRefresh } from "@slotform/query/tanstack-query";
import { RowFailed } from "@slotform/react-ui/components/loading";
import { Pane } from "@slotform/react-ui/components/pane";
import { Gate, Shell } from "@slotform/react-ui/components/shell";
import {
	createFileRoute,
	Navigate,
	Outlet,
	useLocation,
	useRouter,
} from "@tanstack/react-router";
import { Mark } from "../../components/mark.tsx";
import { api } from "../../lib/api.ts";

export const Route = createFileRoute("/_app")({
	component: App,
});

const SESSION = api.auth.session.query();

function App() {
	const router = useRouter();
	const { status, data, refreshing } = useQuery(SESSION);
	const refresh = useRefresh();
	const at = useLocation({ select: ({ pathname }) => pathname.split("/")[1] });
	if (status === "failed")
		return (
			<Gate>
				<Pane brand={<Mark />} title="The server does not answer">
					<RowFailed
						title="The session did not load"
						onRetry={() => refresh(SESSION)}
					/>
				</Pane>
			</Gate>
		);
	if (data === undefined || (data === null && refreshing)) return null;
	if (data === null) return <Navigate to="/sign-in" replace />;
	return (
		<Shell
			brand={<Mark />}
			places={[
				{
					key: "home",
					label: "Home",
					icon: "House",
					href: router.buildLocation({ to: "/home" }).href,
				},
				{
					key: "projects",
					label: "Projects",
					icon: "Folder",
					href: router.buildLocation({ to: "/projects" }).href,
				},
			]}
			foot={[]}
			at={at ?? ""}
		>
			<Outlet />
		</Shell>
	);
}
