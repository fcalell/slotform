import { Button } from "@slotform/react-ui/components/button";
import type { Examples } from "../example.ts";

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
