import { ActionBar } from "@slotform/react-ui/components/action-bar";
import type { Examples } from "../example.ts";

export const examples = {
	save: {
		rest: () => (
			<ActionBar
				acts={[
					{ label: "Discard", onAct: () => {} },
					{ label: "Save changes", onAct: () => {} },
				]}
			/>
		),
		disabled: () => (
			<ActionBar
				acts={[
					{ label: "Discard", onAct: () => {} },
					{
						label: "Save changes",
						blocked: "Nothing has changed yet.",
						onAct: () => {},
					},
				]}
			/>
		),
	},
	refused: {
		error: {
			render: () => (
				<ActionBar
					acts={[
						{ label: "Discard", onAct: () => {} },
						{
							label: "Save changes",
							onAct: () => Promise.reject(new Error("The save was refused.")),
						},
					]}
				/>
			),
			play: async ({ canvas, userEvent }) => {
				await userEvent.click(
					canvas.getByRole("button", { name: "Save changes" }),
				);
			},
		},
	},
	chosen: {
		rest: () => (
			<ActionBar
				chosen={{ count: 3, of: 24, noun: "deploys", onAll: () => {} }}
				acts={[
					{ label: "Cancel", onAct: () => {} },
					{ label: "Redeploy", onAct: () => {} },
				]}
			/>
		),
		disabled: () => (
			<ActionBar
				chosen={{ count: 3, of: 24, noun: "deploys", onAll: () => {} }}
				acts={[
					{ label: "Cancel", onAct: () => {} },
					{
						label: "Redeploy",
						blocked: "A deploy that is still building cannot be redeployed.",
						onAct: () => {},
					},
				]}
			/>
		),
	},
	rollback: {
		rest: () => (
			<ActionBar
				acts={[
					{ label: "Keep this deploy", onAct: () => {} },
					{ label: "Roll back", destructive: true, onAct: () => {} },
				]}
			/>
		),
		pending: () => (
			<ActionBar
				acts={[
					{ label: "Keep this deploy", onAct: () => {} },
					{ label: "Roll back", destructive: true, onAct: () => {} },
				]}
				pending={{
					sentence: "Rolling production back to a1f9c3e",
					until: new Date(Date.now() + 90_000),
				}}
			/>
		),
	},
} satisfies Examples;
