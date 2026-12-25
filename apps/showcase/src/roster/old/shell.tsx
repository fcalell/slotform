import { Banner } from "@slotform/react-ui/components/old/banner";
import { Pane } from "@slotform/react-ui/components/old/pane";
import { Section } from "@slotform/react-ui/components/old/section";
import { Panes, Shell } from "@slotform/react-ui/components/old/shell";
import type { PlaceSpec } from "@slotform/ui-core/descriptors";
import { BREAKPOINT_PX } from "@slotform/ui-core/tokens";
import { expect, waitFor } from "storybook/test";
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
	},
	{
		label: "Bugs",
		icon: "ListChecks",
		route: "/boards/bugs",
		count: 23,
	},
	{
		label: "Platform",
		icon: "Folder",
		route: "/boards/platform",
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

const standing = (root: HTMLElement) =>
	root.querySelector("[data-region] nav[aria-label=Places]") !== null;

const frames = () =>
	new Promise((done) =>
		requestAnimationFrame(() => requestAnimationFrame(done)),
	);

export const examples = {
	fit: {
		selected: {
			render: () => (
				<div data-region="">
					<Shell places={PLACES} switcher={SWITCHER}>
						{home}
					</Shell>
				</div>
			),
			play: async ({ canvas, canvasElement }) => {
				const region =
					canvasElement.querySelector<HTMLElement>("[data-region]");
				if ((region?.offsetWidth ?? 0) < BREAKPOINT_PX.tablet) {
					expect(standing(canvasElement)).toBe(false);
					expect(canvas.getByRole("button", { name: "Places" })).toBeDefined();
					return;
				}
				const page = canvasElement.querySelector<HTMLElement>("[data-page]");
				const root = document.documentElement;
				expect(standing(canvasElement)).toBe(true);
				root.dataset.density = "touch";
				await frames();
				expect(standing(canvasElement)).toBe(true);
				delete root.dataset.density;
				for (const [width, stands] of [
					["360px", false],
					["", true],
					["360px", false],
					["", true],
				] as const) {
					if (region) region.style.width = width;
					await waitFor(() => expect(standing(canvasElement)).toBe(stands));
					expect(canvasElement.querySelector("[data-page]")).toBe(page);
					expect(document.body.scrollWidth).toBeLessThanOrEqual(innerWidth);
				}
			},
		},
	},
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
				places={PLACES}
				groups={[{ label: "Boards", places: BOARDS }]}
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
