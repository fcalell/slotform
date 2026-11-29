import { Button } from "@slotform/react-ui/components/button";
import { Pane } from "@slotform/react-ui/components/pane";
import { Panes, Shell } from "@slotform/react-ui/components/shell";
import { toast } from "@slotform/react-ui/lib/toast";
import type { PlaceSpec } from "@slotform/ui-core/descriptors";
import type { StoryObj } from "@storybook/react-vite";
import { screen } from "storybook/test";
import type { Examples } from "../example.ts";

const PLACES: PlaceSpec[] = [
	{ label: "Projects", icon: "Folder", route: "/projects" },
	{ label: "Deploys", icon: "Rocket", route: "/deploys" },
];

const deploys = (label: string, onAct: () => void) => (
	<Shell places={PLACES}>
		<Panes title="Deploys">
			<Pane>
				<Button label={label} onAct={onAct} />
			</Pane>
		</Panes>
	</Shell>
);

const press =
	(
		label: string,
		role: "dialog" | "alertdialog",
		sentence: string,
	): NonNullable<StoryObj["play"]> =>
	async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole("button", { name: label }));
		await screen.findByRole(role, { name: sentence });
	};

export const examples = {
	plain: {
		rest: {
			render: () => deploys("Copy URL", () => toast("URL copied")),
			play: press("Copy URL", "dialog", "URL copied"),
		},
	},
	withAct: {
		rest: {
			render: () =>
				deploys("Deploy", () =>
					toast("Deploy started", {
						act: { label: "View", onAct: () => {} },
					}),
				),
			play: press("Deploy", "dialog", "Deploy started"),
		},
	},
	failed: {
		rest: {
			render: () =>
				deploys("Redeploy", () =>
					toast("The redeploy could not start.", { tone: "failed" }),
				),
			play: press("Redeploy", "alertdialog", "The redeploy could not start."),
		},
	},
} satisfies Examples;
