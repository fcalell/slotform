import { Banner } from "@slotform/react-ui/components/banner";
import { Pane } from "@slotform/react-ui/components/pane";
import { Section } from "@slotform/react-ui/components/section";
import { Panes, Shell } from "@slotform/react-ui/components/shell";
import type { PlaceSpec } from "@slotform/ui-core/descriptors";
import type { Examples } from "../example.ts";

const PLACES: PlaceSpec[] = [
	{ label: "Home", icon: "House", route: "/home" },
	{
		label: "Projects",
		icon: "Folder",
		route: "/projects",
		children: [
			{ label: "Deploys", icon: "Rocket", route: "/deploys", count: 2 },
			{ label: "Domains", icon: "Globe", route: "/domains" },
			{ label: "Logs", icon: "Logs", route: "/logs" },
		],
	},
	{ label: "Releases", icon: "Rocket", route: "/releases" },
	{ label: "Members", icon: "Users", route: "/members" },
	{ label: "Settings", icon: "Settings", route: "/settings" },
];

const BOARDS: PlaceSpec[] = [
	{
		label: "Launch week",
		icon: "ListChecks",
		route: "/boards/launch",
		count: 8,
		group: "Boards",
	},
	{
		label: "Bugs",
		icon: "ListChecks",
		route: "/boards/bugs",
		count: 23,
		group: "Boards",
	},
	{
		label: "Platform",
		icon: "Folder",
		route: "/boards/platform",
		group: "Boards",
		children: [
			{ label: "Runtime", icon: "ListChecks", route: "/boards/runtime" },
			{ label: "Billing", icon: "ListChecks", route: "/boards/billing" },
		],
	},
];

const SWITCHER = {
	label: "Workspaces",
	options: [
		{ value: "acme", label: "Acme", leading: { avatar: { name: "Acme" } } },
		{
			value: "globex",
			label: "Globex",
			leading: { avatar: { name: "Globex" } },
		},
	],
	value: "acme",
	onChange: () => {},
};

const home = (
	<Panes title="Home">
		<Pane>
			<Section
				title="Recent deploys"
				items={[
					{
						key: "d1",
						leading: { avatar: { name: "Ana Ruiz" } },
						title: "Fix the cart totals when a coupon expires",
						facts: [{ tone: "done", label: "Ready" }, "storefront"],
					},
					{
						key: "d2",
						leading: { avatar: { name: "Jonas Becker" } },
						title: "Raise the API rate limit for partners",
						facts: [{ tone: "running", label: "Building" }, "api"],
					},
				]}
			/>
		</Pane>
	</Panes>
);

export const examples = {
	workspace: {
		rest: () => (
			<Shell places={PLACES} switcher={SWITCHER}>
				{home}
			</Shell>
		),
	},
	boards: {
		rest: () => (
			<Shell
				places={[...PLACES, ...BOARDS]}
				groups={[{ label: "Boards", icon: "ListChecks" }]}
				switcher={SWITCHER}
			>
				{home}
			</Shell>
		),
	},
	trialEnding: {
		rest: () => (
			<Shell
				places={PLACES}
				banner={
					<Banner
						tone="attention"
						sentence="Your trial ends in 3 days. Add a card to keep deploying."
						act={{ label: "Add card", onAct: () => {} }}
					/>
				}
			>
				{home}
			</Shell>
		),
	},
} satisfies Examples;
