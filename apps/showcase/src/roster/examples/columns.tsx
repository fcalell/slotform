import { Columns } from "@slotform/react-ui/components/columns";
import { Section } from "@slotform/react-ui/components/section";
import type { Examples } from "../example.ts";

export const examples = {
	stages: {
		rest: () => (
			<Columns>
				<Section
					title="Building"
					items={[
						{
							key: "billing-api",
							leading: { icon: "Folder" },
							title: "billing-api",
							facts: ["main", "Ana Ruiz"],
						},
					]}
				/>
				<Section
					title="Preview"
					items={[
						{
							key: "docs-site",
							leading: { icon: "Folder" },
							title: "docs-site",
							facts: ["fix/search", "Lee Park"],
						},
						{
							key: "dashboard",
							leading: { icon: "Folder" },
							title: "dashboard",
							facts: ["feat/usage", "Sam Okafor"],
						},
					]}
				/>
				<Section
					title="Production"
					items={[
						{
							key: "marketing",
							leading: { icon: "Folder" },
							title: "marketing",
							facts: ["main", "Ana Ruiz"],
						},
					]}
				/>
			</Columns>
		),
	},
	overview: {
		rest: () => (
			<Columns fit="half">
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
