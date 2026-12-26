import {
	AccentChoice,
	ModeChoice,
} from "@slotform/react-ui/components/look";
import { useState } from "react";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Look",
	parameters: { layout: "fullscreen" },
};

const ACCENTS = [
	{ name: "Ember", hue: 42 },
	{ name: "Amber", hue: 78 },
	{ name: "Lagoon", hue: 205 },
];

export const Usual = () => {
	const [mode, setMode] = useState<"system" | "light" | "dark">("system");
	const [accent, setAccent] = useState(42);
	return (
		<Sheet>
			<ModeChoice
				title="Theme"
				value={mode}
				accent={accent}
				onChange={setMode}
			/>
			<AccentChoice
				title="Accent"
				accents={ACCENTS}
				value={accent}
				onChange={setAccent}
			/>
		</Sheet>
	);
};
