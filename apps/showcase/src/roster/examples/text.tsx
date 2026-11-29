import { Button } from "@slotform/react-ui/components/button";
import { Text } from "@slotform/react-ui/components/text";
import type { Examples } from "../example.ts";

export const examples = {
	branches: {
		rest: () => (
			<Text>
				{[
					"Every push to ",
					{ code: "main" },
					" deploys to production. Every other branch gets a preview deploy of its own.",
				]}
			</Text>
		),
	},
	note: {
		rest: () => (
			<Text kind="meta">A deleted project stays restorable for 30 days.</Text>
		),
	},
	resend: {
		rest: () => (
			<Text kind="meta">
				Didn't get the code?{" "}
				<Button fit="inline" label="Resend" onAct={() => {}} />
			</Text>
		),
	},
} satisfies Examples;
