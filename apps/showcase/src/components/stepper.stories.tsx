import { ControlRow, Group } from "@slotform/react-ui/components/row";
import { StepCount, Stepper } from "@slotform/react-ui/components/stepper";
import { useState } from "react";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Stepper",
	parameters: { layout: "fullscreen" },
};

export const Usual = () => {
	const [target, setTarget] = useState(21);
	const [rounds, setRounds] = useState(1);
	const heat = { min: 5, max: 30, step: 0.5, unit: "°" };
	return (
		<Sheet>
			<Group title="At the end of a row">
				<ControlRow icon="Thermometer" title="Living room">
					<Stepper
						label="the living room"
						value={target}
						{...heat}
						onChange={setTarget}
					/>
				</ControlRow>
				<ControlRow icon="Repeat" title="Rounds" fact="At its least">
					<Stepper
						label="rounds"
						value={rounds}
						min={1}
						max={50}
						step={1}
						unit=""
						onChange={setRounds}
					/>
				</ControlRow>
			</Group>
			<Group title="Large">
				<Stepper
					large
					label="the target temperature"
					value={target}
					{...heat}
					onChange={setTarget}
				/>
			</Group>
			<Group title="How far a task is">
				<div className="grid gap-6">
					<StepCount at={2} of={4} />
					<StepCount what="Question" at={3} of={3} />
				</div>
			</Group>
		</Sheet>
	);
};
