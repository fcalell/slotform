import { Button } from "@slotform/react-ui/components/button";
import { Toolbar } from "@slotform/react-ui/components/toolbar";
import type { Examples } from "../example.ts";

export const examples = {
	deploys: {
		rest: () => (
			<Toolbar
				search={{
					value: "",
					onChange: () => {},
					placeholder: "Search deploys",
				}}
				chips={[
					{ family: "neutral", label: "Branch: main", onRemove: () => {} },
					{ family: "neutral", label: "Author: Ana Ruiz", onRemove: () => {} },
				]}
			>
				<Button
					act="secondary"
					icon="ListFilter"
					label="Filter"
					count={2}
					onAct={() => {}}
				/>
				<Button
					act="secondary"
					icon="ArrowUpDown"
					label="Sort"
					onAct={() => {}}
				/>
			</Toolbar>
		),
	},
	releases: {
		rest: () => (
			<Toolbar
				search={{
					value: "",
					onChange: () => {},
					placeholder: "Search releases",
				}}
				filters={[
					{
						label: "Stage",
						options: [
							{ value: "building", label: "Building" },
							{ value: "preview", label: "Preview" },
							{ value: "production", label: "Production" },
						],
						value: null,
						onChange: () => {},
					},
				]}
			/>
		),
	},
	views: {
		rest: () => (
			<Toolbar
				tabs={[
					{ href: "/deploys", label: "All" },
					{ href: "/requests", label: "Requests" },
					{ href: "/releases", label: "Releases" },
				]}
				search={{ value: "", onChange: () => {} }}
			/>
		),
	},
} satisfies Examples;
