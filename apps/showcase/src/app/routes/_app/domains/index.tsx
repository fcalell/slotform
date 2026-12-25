import { preload } from "@slotform/query/preload";
import { Pane } from "@slotform/react-ui/components/old/pane";
import { Section } from "@slotform/react-ui/components/old/section";
import { toast } from "@slotform/react-ui/lib/toast";
import { createFileRoute } from "@tanstack/react-router";
import { act } from "../../../lib/act.ts";
import { api } from "../../../lib/api.ts";

export const Route = createFileRoute("/_app/domains/")({
	loader: ({ context }) =>
		preload(context.queryClient, api.domains.list.query()),
	component: Domains,
});

function Domains() {
	const domains = api.domains.list.query();
	return (
		<Pane
			acts={[
				{
					key: "add",
					primary: true,
					icon: "Plus",
					label: "Add domain",
					onAct: act,
				},
			]}
			read={domains}
			empty={{ sentence: "No domain is connected." }}
		>
			<Section
				items={domains.select((rows) =>
					rows.map((domain) => ({
						key: domain.name,
						title: domain.name,
						facts: [{ tone: domain.state }, ...domain.meta.split(" · ")],
						href: `#${domain.name}`,
						more: [
							...(domain.state === "waiting"
								? [
										{
											key: "verify",
											label: "Verify",
											icon: "ShieldCheck" as const,
											href: "/domains/verify" as const,
										},
									]
								: []),
							{
								key: "copy",
								label: "Copy name",
								icon: "Copy" as const,
								onAct: () => toast("Name copied"),
							},
						],
					})),
				)}
			/>
		</Pane>
	);
}
