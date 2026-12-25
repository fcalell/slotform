import { Card } from "@slotform/react-ui/components/old/card";
import { Section } from "@slotform/react-ui/components/old/section";
import { Slider } from "@slotform/react-ui/components/old/slider";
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
