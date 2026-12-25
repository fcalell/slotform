import { preload } from "@slotform/query/preload";
import { useQuery } from "@slotform/query/tanstack-query";
import { Banner } from "@slotform/react-ui/components/old/banner";
import { Gate } from "@slotform/react-ui/components/old/gate";
import { Section } from "@slotform/react-ui/components/old/section";
import { createFileRoute } from "@tanstack/react-router";
import { act } from "../lib/act.ts";
import { api } from "../lib/api.ts";

export const Route = createFileRoute("/connect")({
	loader: ({ context }) =>
		preload(context.queryClient, api.workspaces.list.query()),
	component: Connect,
});

const EXPIRED =
	"This connection request has expired. Start it again from your client.";

function Connect() {
	const request = useQuery(api.account.request.query());
	const workspaces = api.workspaces.list.query();
	return (
		<Gate
			step={{ at: 1, of: 2 }}
			title="Choose a workspace"
			banner={
				request.status === "failed" ? (
					<Banner tone="attention" sentence={EXPIRED} />
				) : undefined
			}
		>
			<Section
				title="Workspaces"
				items={workspaces.select((rows) =>
					rows.map((item) => ({
						key: item.name,
						title: item.name,
						facts: [item.meta],
						leading: { avatar: { name: item.name } },
						onOpen: act,
					})),
				)}
				empty={{ sentence: "No workspace is open to you." }}
			/>
		</Gate>
	);
}
