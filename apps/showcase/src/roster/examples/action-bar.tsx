import { ActionBar } from "@slotform/react-ui/components/action-bar";
import type { Examples } from "../example.ts";

export const examples = {
	save: {
		rest: () => (
			<ActionBar
				acts={[
					{ key: "discard", label: "Discard", onAct: () => {} },
					{
						key: "save-changes",
						primary: true,
						label: "Save changes",
						onAct: () => {},
					},
				]}
			/>
		),
		disabled: () => (
			<ActionBar
				acts={[
					{ key: "discard", label: "Discard", onAct: () => {} },
					{
						key: "save-changes",
						primary: true,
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
						{ key: "discard", label: "Discard", onAct: () => {} },
						{
							key: "save-changes",
							primary: true,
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
					{ key: "cancel", label: "Cancel", onAct: () => {} },
					{
						key: "redeploy",
						primary: true,
						label: "Redeploy",
						onAct: () => {},
					},
				]}
			/>
		),
		disabled: () => (
			<ActionBar
				chosen={{ count: 3, of: 24, noun: "deploys", onAll: () => {} }}
				acts={[
					{ key: "cancel", label: "Cancel", onAct: () => {} },
					{
						key: "redeploy",
						primary: true,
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
					{
						key: "keep-this-deploy",
						primary: true,
						label: "Keep this deploy",
						onAct: () => {},
					},
					{
						key: "roll-back",
						label: "Roll back",
						destructive: true,
						onAct: () => {},
					},
				]}
			/>
		),
		pending: () => (
			<ActionBar
				acts={[
					{
						key: "keep-this-deploy",
						primary: true,
						label: "Keep this deploy",
						onAct: () => {},
					},
					{
						key: "roll-back",
						label: "Roll back",
						destructive: true,
						onAct: () => {},
					},
				]}
				pending={{
					sentence: "Rolling production back to a1f9c3e",
					until: new Date(Date.now() + 90_000),
				}}
			/>
		),
	},
} satisfies Examples;
