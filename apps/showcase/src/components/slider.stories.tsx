import { Group } from "@slotform/react-ui/components/row";
import { Slider } from "@slotform/react-ui/components/slider";
import { useState } from "react";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Slider",
	parameters: { layout: "fullscreen" },
};

export const Usual = () => {
	const [light, setLight] = useState(60);
	const [shown, setShown] = useState(60);
	const [at, setAt] = useState(0);
	return (
		<Sheet>
			<Group title="Brightness" note={`${shown}%`}>
				<div className="flex">
					<Slider
						label="Brightness"
						value={light}
						onMove={setShown}
						onChange={setLight}
					/>
				</div>
			</Group>
			<Group title="At its start, up to 12">
				<div className="flex">
					<Slider label="Volume" value={at} max={12} onChange={setAt} />
				</div>
			</Group>
		</Sheet>
	);
};
