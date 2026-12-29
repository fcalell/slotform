import { useMutation } from "@slotform/query/tanstack-query";
import { ButtonText } from "@slotform/react-ui/components/button";
import { Pane } from "@slotform/react-ui/components/pane";
import { Empty, Group, Row } from "@slotform/react-ui/components/row";
import { Search } from "@slotform/react-ui/components/search";
import { Panes } from "@slotform/react-ui/components/shell";
import {
	createFileRoute,
	Outlet,
	useParams,
	useRouter,
} from "@tanstack/react-router";
import { useState } from "react";
import { Read } from "../../../components/read.tsx";
import { api } from "../../../lib/api.ts";
import { projectLink, STAGES } from "../../../lib/projects.ts";

export const Route = createFileRoute("/_app/projects")({
	component: Projects,
});

function Projects() {
	const router = useRouter();
	const { projectId } = useParams({ strict: false });
	const create = useMutation(api.projects.create.mutation());
	const [find, setFind] = useState("");
	return (
		<Panes
			front={projectId === undefined ? "left" : "right"}
			right={projectId === undefined ? undefined : <Outlet />}
			left={
				<Pane
					place
					title="Projects"
					action={
						<ButtonText
							icon="Plus"
							label="New project"
							onAct={async () => {
								const { id } = await create();
								await router.navigate(projectLink(id));
							}}
						/>
					}
					search={
						<Search label="Search projects" value={find} onChange={setFind} />
					}
				>
					<Read of={api.projects.list.query()} what="Your projects">
						{(projects) => {
							const found = projects.filter(({ name, about }) =>
								`${name}\n${about}`.toLowerCase().includes(find.toLowerCase()),
							);
							return (
								<Group>
									{found.length === 0 && (
										<Empty>
											{projects.length === 0
												? "There are no projects yet."
												: `Nothing matches "${find}".`}
										</Empty>
									)}
									{found.map(({ id, name, about, stage }) => (
										<Row
											key={id}
											icon="Folder"
											title={name}
											line={about}
											fact={STAGES[stage]}
											find={find}
											current={id === projectId}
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
