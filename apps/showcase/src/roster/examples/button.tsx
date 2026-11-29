import { Button } from "@slotform/react-ui/components/button";
import { Pane } from "@slotform/react-ui/components/pane";
import { Panes, Shell } from "@slotform/react-ui/components/shell";
import type { PlaceSpec } from "@slotform/ui-core/descriptors";
import { screen } from "storybook/test";
import type { Examples } from "../example.ts";

const PLACES: PlaceSpec[] = [
	{ label: "Projects", icon: "Folder", route: "/projects" },
	{ label: "Settings", icon: "Settings", route: "/settings" },
];

export const examples = {
	save: {
		rest: () => <Button label="Save changes" onAct={() => {}} />,
		disabled: () => (
			<Button
				label="Save changes"
				blocked="Nothing has changed yet."
				onAct={() => {}}
			/>
		),
		pending: {
			render: () => (
				<Button
					label="Save changes"
					onAct={() => new Promise<never>(() => {})}
				/>
			),
			play: async ({ canvas, userEvent }) => {
				await userEvent.click(
					canvas.getByRole("button", { name: "Save changes" }),
				);
			},
		},
	},
	download: {
		rest: () => (
			<Button
				act="secondary"
				icon="Download"
				label="Export"
				count={128}
				onAct={() => {}}
			/>
		),
		disabled: () => (
			<Button
				act="secondary"
				icon="Download"
				label="Export"
				count={128}
				wait={30}
				onAct={() => {}}
			/>
		),
	},
	revoke: {
		rest: {
			render: () => (
				<Shell places={PLACES}>
					<Panes title="Settings">
						<Pane>
							<Button
								act="destructive"
								label="Revoke key"
								confirm={{
									title: "Revoke the deploy key?",
									sentence: "Builds that use it fail from their next run.",
								}}
								onAct={() => {}}
							/>
						</Pane>
					</Panes>
				</Shell>
			),
			play: async ({ canvas, userEvent }) => {
				await userEvent.click(
					await canvas.findByRole("button", { name: "Revoke key" }),
				);
				await screen.findByRole("alertdialog", {
					name: "Revoke the deploy key?",
				});
			},
		},
	},
	remove: {
		rest: () => (
			<Button
				glyph
				act="destructive"
				icon="Trash2"
				label="Remove member"
				onAct={() => {}}
			/>
		),
		disabled: () => (
			<Button
				glyph
				act="destructive"
				icon="Trash2"
				label="Remove member"
				blocked="The owner cannot be removed."
				onAct={() => {}}
			/>
		),
	},
} satisfies Examples;
