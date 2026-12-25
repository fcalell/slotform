import { Waveform } from "@slotform/react-ui/components/old/waveform";
import { useState } from "react";
import { expect, userEvent, waitFor } from "storybook/test";
import type { Examples } from "../example.ts";

const VALUES = Float32Array.from(
	{ length: 600 },
	(_, i) => 0.2 + 0.7 * Math.abs(Math.sin(i / 11) * Math.sin(i / 37)),
);

function Seeking(props: { fit?: "bar" }) {
	const [at, setAt] = useState(312);
	return (
		<Waveform
			label="Seek the standup"
			peaks={{ values: VALUES }}
			duration={1384}
			at={at}
			onSeek={setAt}
			fit={props.fit}
		/>
	);
}

export const examples = {
	recording: {
		rest: () => <Seeking />,
		focus: {
			render: () => <Seeking />,
			play: async ({ canvas }) => {
				const seek = canvas.getByRole("slider", { name: "Seek the standup" });
				await userEvent.tab();
				await expect(seek).toHaveFocus();
				const before = Number(seek.getAttribute("aria-valuenow"));
				await userEvent.keyboard("{ArrowRight}");
				await waitFor(() =>
					expect(Number(seek.getAttribute("aria-valuenow"))).toBeGreaterThan(
						before,
					),
				);
			},
		},
	},
	bar: {
		rest: () => <Seeking fit="bar" />,
	},
} satisfies Examples;
