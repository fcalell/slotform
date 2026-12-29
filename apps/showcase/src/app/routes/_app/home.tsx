import { useMutation, useQuery } from "@slotform/query/tanstack-query";
import { Pane } from "@slotform/react-ui/components/pane";
import { Empty, Group, Row } from "@slotform/react-ui/components/row";
import { Panes } from "@slotform/react-ui/components/shell";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { Read } from "../../components/read.tsx";
import { api } from "../../lib/api.ts";
import { projectLink } from "../../lib/projects.ts";

export const Route = createFileRoute("/_app/home")({
	component: Home,
});

function Home() {
	const router = useRouter();
	const session = useQuery(api.auth.session.query());
	const signOut = useMutation(api.auth.signOut.mutation());
	return (
		<Panes
			front="left"
			left={
				<Pane
					place
					title="Home"
					subtitle={session.data?.user.email}
					more={[
						{
							key: "sign-out",
							icon: "LogOut",
							label: "Sign out",
							line: "Leave the app on this device.",
							onAct: () => signOut(),
						},
					]}
				>
					<Read of={api.projects.list.query()} what="Your projects">
						{(projects) => {
							const active = projects.filter(({ stage }) => stage === "active");
							return (
								<Group title="Active projects">
									{active.length === 0 && <Empty>No project is active.</Empty>}
									{active.map(({ id, name, about }) => (
										<Row
											key={id}
											icon="Folder"
											title={name}
											line={about}
											href={router.buildLocation(projectLink(id)).href}
										/>
									))}
								</Group>
							);
						}}
					</Read>
				</Pane>
			}
		/>
	);
}
