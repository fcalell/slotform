import { Button } from "@slotform/react-ui/components/old/button";
import { Text } from "@slotform/react-ui/components/old/text";
import type { Examples } from "../example.ts";
import { blockedLink } from "../host.ts";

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
				Didn't get the code? <Button label="Resend" onAct={() => {}} />
			</Text>
		),
	},
	"blocked-link": {
		rest: {
			render: () => (
				<Text>
					The deploy log is kept for a week.{" "}
					<Button
						label="Open the log"
						href="/logs/deploy"
						blocked="The log is still being written."
					/>
				</Text>
			),
			play: blockedLink("Open the log", /still being written/),
		},
	},
} satisfies Examples;
