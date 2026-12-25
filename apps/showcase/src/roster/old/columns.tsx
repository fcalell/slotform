import { Columns } from "@slotform/react-ui/components/old/columns";
import { Pane } from "@slotform/react-ui/components/old/pane";
import { Section } from "@slotform/react-ui/components/old/section";
import { Panes } from "@slotform/react-ui/components/old/shell";
import type { Examples } from "../example.ts";

export const examples = {
	overview: {
		rest: () => (
			<Panes title="Overview">
				<Pane>
					<Columns>
						<Section
							title="Domains"
							items={[
								{
									key: "northwind.dev",
									title: "northwind.dev",
									facts: ["Verified"],
								},
								{
									key: "docs.northwind.dev",
									title: "docs.northwind.dev",
									facts: ["Verified"],
								},
							]}
						/>
						<Section
							title="Members"
							items={[
								{
									key: "ana",
									leading: { avatar: { name: "Ana Ruiz" } },
									title: "Ana Ruiz",
									facts: ["Owner"],
								},
								{
									key: "lee",
									leading: { avatar: { name: "Lee Park" } },
									title: "Lee Park",
									facts: ["Member"],
								},
							]}
						/>
					</Columns>
				</Pane>
			</Panes>
		),
	},
} satisfies Examples;
