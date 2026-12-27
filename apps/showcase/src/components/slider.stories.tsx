import { Group } from "@slotform/react-ui/components/row";
import {
	EndRow,
	Slider,
	SliderRow,
	SliderRows,
} from "@slotform/react-ui/components/slider";
import { Switch } from "@slotform/react-ui/components/switch";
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
	const [warm, setWarm] = useState(2700);
	const [heat, setHeat] = useState(21.5);
	const [lamp, setLamp] = useState(30);
	const [blind, setBlind] = useState(0);
	const [kettle, setKettle] = useState(true);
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
			<Group title="From 2,000 to 6,500, in steps of 100" note={`${warm} K`}>
				<div className="flex">
					<Slider
						label="Warmth of the light"
						min={2000}
						max={6500}
						step={100}
						value={warm}
						onMove={setWarm}
						onChange={setWarm}
					/>
				</div>
			</Group>
			<Group title="From 5 to 30, in halves" note={`${heat}°`}>
				<div className="flex">
					<Slider
						label="Target temperature"
						min={5}
						max={30}
						step={0.5}
						value={heat}
						onMove={setHeat}
						onChange={setHeat}
					/>
				</div>
			</Group>
			<Group title="In rows">
				<SliderRows>
					<SliderRow
						icon="Lamp"
						title="Floor lamp"
						value={lamp}
						words={(value) => (value === 0 ? "Off" : `${value}%`)}
						onChange={setLamp}
					/>
					<SliderRow
						icon="Blinds"
						title="Blinds"
						value={blind}
						words={(value) => (value === 0 ? "Closed" : `${value}%`)}
						onChange={setBlind}
					/>
					<EndRow icon="Plug" title="Kettle">
						{kettle ? "On" : "Off"}
						<Switch label="Kettle" on={kettle} onChange={setKettle} />
					</EndRow>
					<EndRow icon="Lamp" title="Desk lamp">
						No longer there
					</EndRow>
				</SliderRows>
			</Group>
		</Sheet>
	);
};
