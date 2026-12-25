import { PickerSegments } from "@slotform/react-ui/components/old/picker-segments";
import type { Examples } from "../example.ts";
import { readIn } from "../reads.ts";

const ENVIRONMENTS = [
	{ value: "production", label: "Production" },
	{ value: "preview", label: "Preview" },
	{ value: "development", label: "Development" },
];

export const examples = {
	environment: {
		rest: () => (
			<PickerSegments
				label="Environment"
				options={ENVIRONMENTS}
				value="production"
				onChange={() => {}}
			/>
		),
		loading: () => (
			<PickerSegments
				label="Environment"
				options={ENVIRONMENTS}
				value={readIn("picker/environment", "loading", "production", "")}
				onChange={() => {}}
			/>
		),
	},
} satisfies Examples;
