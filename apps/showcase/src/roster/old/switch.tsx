import { Switch } from "@slotform/react-ui/components/old/switch";
import type { Examples } from "../example.ts";

export const examples = {
	previews: {
		rest: () => (
			<Switch
				label="Preview deploys"
				description="Build every branch pushed to the repository."
				checked={false}
				onChange={() => {}}
			/>
		),
		selected: () => (
			<Switch
				label="Preview deploys"
				description="Build every branch pushed to the repository."
				checked
				onChange={() => {}}
			/>
		),
	},
	alerts: {
		rest: () => (
			<Switch
				label="Email me when a deploy fails"
				checked={false}
				onChange={() => {}}
			/>
		),
		selected: () => (
			<Switch
				label="Email me when a deploy fails"
				checked
				onChange={() => {}}
			/>
		),
	},
} satisfies Examples;
