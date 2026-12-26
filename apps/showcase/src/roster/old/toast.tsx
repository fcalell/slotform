import { OutcomeError } from "@slotform/api/client";
import { Button } from "@slotform/react-ui/components/old/button";
import { Pane } from "@slotform/react-ui/components/old/pane";
import { Panes, Shell } from "@slotform/react-ui/components/old/shell";
import { toast } from "@slotform/react-ui/lib/toast";
import type { PlaceSpec } from "@slotform/ui-core/descriptors";
import { sent } from "@slotform/ui-core/form";
import type { StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, screen, waitFor, within } from "storybook/test";
import { api } from "../../app/lib/api.ts";
import type { Examples } from "../example.ts";
import { heardOnce, hostOf, listen } from "../host.ts";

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

const SENT: string[] = [];

const SUBMIT = api.forms.submit.mutation();

const INPUT = {
	workspaceId: "acme",
	title: "Rotate the deploy key",
	kind: "change" as const,
	seats: 1,
	urgent: false,
};

function failingFirst(label: string, fails: number): typeof SUBMIT {
	let call = 0;
	return {
		...SUBMIT,
		options: {
			...SUBMIT.options,
			mutationFn: async () => {
				SENT.push(label);
				if (call++ < fails) throw new OutcomeError({ status: "failed" });
				return null;
			},
		},
	};
}

function Failing() {
	const [rebuild] = useState(() => failingFirst("Rebuild", 9));
	const [purge] = useState(() => failingFirst("Purge cache", 1));
	SENT.length = 0;
	return (
		<Shell places={PLACES}>
			<Panes title="Deploys">
				<Pane>
					<Button
						glyph
						icon="RefreshCw"
						label="Rebuild"
						send={sent(rebuild, INPUT)}
					/>
					<Button
						glyph
						icon="Trash2"
						label="Purge cache"
						send={sent(purge, INPUT)}
					/>
				</Pane>
			</Panes>
		</Shell>
	);
}

const press =
	(
		label: string,
		role: "dialog" | "alertdialog",
		sentence: string,
	): NonNullable<StoryObj["play"]> =>
	async ({ canvas, userEvent }) => {
		const button = await canvas.findByRole("button", { name: label });
		const listening = listen();
		await userEvent.click(button);
		await screen.findByRole(role, { name: sentence });
		await heardOnce(listening, sentence);
		listening.stop();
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
	"repeated-failures": {
		rest: {
			render: () => <Failing />,
			play: async ({ canvas, loaded, userEvent }) => {
				const host = hostOf(loaded);
				const retries = async () =>
					(await host.ax()).filter(
						(node) => node.role === "button" && node.name === "Try again",
					).length;
				const press = async (name: string) =>
					userEvent.click(await canvas.findByRole("button", { name }));
				await press("Rebuild");
				await waitFor(async () => expect(await retries()).toBe(1));
				await press("Rebuild");
				await waitFor(() => expect(SENT).toEqual(["Rebuild", "Rebuild"]));
				await waitFor(async () => expect(await retries()).toBe(1));
				await press("Purge cache");
				await waitFor(async () => expect(await retries()).toBe(2));
				const purged = screen
					.getAllByRole("alertdialog")
					.find((toast) => within(toast).queryByText(/Purge cache/));
				if (!purged) throw new Error("no toast for Purge cache");
				await userEvent.click(
					within(purged).getByRole("button", { name: "Try again" }),
				);
				await waitFor(async () => expect(await retries()).toBe(1));
				await expect(SENT).toEqual([
					"Rebuild",
					"Rebuild",
					"Purge cache",
					"Purge cache",
				]);
			},
		},
	},
} satisfies Examples;
