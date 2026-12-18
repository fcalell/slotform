import { Composer } from "@slotform/react-ui/components/thread";
import type { Examples } from "../example.ts";
import { blockedLink } from "../host.ts";

export const examples = {
	"blocked-link": {
		rest: {
			render: () => (
				<Composer
					value=""
					onChange={() => {}}
					onSend={() => {}}
					placeholder="Ask anything"
					notice={{
						sentence: "This conversation runs on the older model.",
						act: {
							label: "Switch model",
							href: "/settings/model",
							blocked: "The model is set by your organization.",
						},
					}}
				/>
			),
			play: blockedLink("Switch model", /set by your organization/),
		},
	},
} satisfies Examples;
