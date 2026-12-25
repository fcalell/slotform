import { Slider } from "@slotform/react-ui/components/old/slider";
import type { Examples } from "../example.ts";

export const examples = {
	concurrency: {
		rest: () => (
			<Slider
				label="Concurrent builds"
				description="Builds past this wait in the queue."
				min={1}
				max={8}
				value={3}
				onChange={() => {}}
			/>
		),
	},
	sampling: {
		rest: () => (
			<Slider
				label="Trace sampling"
				unit="percent"
				min={0}
				max={100}
				step={5}
				value={25}
				onChange={() => {}}
			/>
		),
	},
} satisfies Examples;
