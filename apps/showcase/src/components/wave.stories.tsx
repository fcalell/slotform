import { Part } from "@slotform/react-ui/components/setting";
import { Recording } from "@slotform/react-ui/components/wave";
import { useState } from "react";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Wave",
	parameters: { layout: "fullscreen" },
};

const VALUES = Array.from({ length: 96 }, (_, index) =>
	Math.abs(
		Math.sin(index * 0.41) * 0.55 +
			Math.sin(index * 1.7) * 0.25 +
			Math.sin(index * 0.09) * 0.2,
	),
);

const LONG = { values: VALUES };
const SHORT = { values: VALUES.slice(0, 64) };

export const Usual = () => {
	const [at, setAt] = useState(212);
	const [note, setNote] = useState(17);
	const [plays, setPlays] = useState(false);
	return (
		<Sheet>
			<Part title="Recording">
				<Recording
					title="Call with the installer"
					peaks={LONG}
					length={754}
					at={at}
					plays={plays}
					onPlay={setPlays}
					onSeek={setAt}
				/>
			</Part>
			<Part title="Recording, in one line">
				<Recording
					low
					title="Voice note"
					peaks={SHORT}
					length={48}
					at={note}
					plays
					onPlay={() => {}}
					onSeek={setNote}
				/>
			</Part>
		</Sheet>
	);
};
