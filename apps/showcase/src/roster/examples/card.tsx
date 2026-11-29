import { Card } from "@slotform/react-ui/components/card";
import { Section } from "@slotform/react-ui/components/section";
import { Slider } from "@slotform/react-ui/components/slider";
import type { Examples } from "../example.ts";

export const examples = {
	builds: {
		rest: () => (
			<Section title="Builds">
				<Card>
					<Slider
						label="Concurrent builds"
						description="Builds past this wait in the queue."
						min={1}
						max={8}
						value={3}
						onChange={() => {}}
					/>
				</Card>
			</Section>
		),
	},
} satisfies Examples;
