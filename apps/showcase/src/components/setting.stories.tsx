import { TextBox } from "@slotform/react-ui/components/field";
import { PickOne } from "@slotform/react-ui/components/pick";
import { Row } from "@slotform/react-ui/components/row";
import {
	Card,
	Form,
	Part,
	Setting,
	SwitchSetting,
} from "@slotform/react-ui/components/setting";
import { useState } from "react";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Setting",
	parameters: { layout: "fullscreen" },
};

export const Usual = () => {
	const [name, setName] = useState("Corner Shop");
	const [speed, setSpeed] = useState("Usual");
	const [on, setOn] = useState(true);
	return (
		<Sheet>
			<Part title="Settings" note="Saved as you write">
				<Setting label="Name" hint="Every device shows it.">
					<TextBox value={name} onSave={setName} />
				</Setting>
				<Setting icon="Gauge" label="With an icon">
					<PickOne
						label="Speed"
						options={["Slow", "Usual", "Fast"]}
						value={speed}
						onChange={setSpeed}
					/>
				</Setting>
				<Setting label="Wrong" wrong="This name is taken.">
					<TextBox value={name} onSave={setName} />
				</Setting>
				<Setting label="A label that is much longer than its column">
					<TextBox value={name} onSave={setName} />
				</Setting>
				<SwitchSetting
					label="Sound"
					hint="It plays once, when the work is done."
					on={on}
					onChange={setOn}
				/>
			</Part>
			<Part title="Rows under a title" rows>
				<Row icon="Laptop" title="Laptop" fact="This device" />
				<Row icon="Smartphone" title="Phone" fact="Today" />
			</Part>
			<Card>
				<Form>
					<Setting label="In a card">
						<TextBox value={name} onSave={setName} />
					</Setting>
					<SwitchSetting label="May be empty" on={!on} onChange={setOn} />
				</Form>
			</Card>
		</Sheet>
	);
};
