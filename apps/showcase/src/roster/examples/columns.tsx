import { Columns } from "@slotform/react-ui/components/columns";
import { Section } from "@slotform/react-ui/components/section";
import type { Examples } from "../example.ts";

export const examples = {
	overview: {
		rest: () => (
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
		),
	},
} satisfies Examples;
