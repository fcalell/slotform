import { ControlRow, Group } from "@slotform/react-ui/components/row";
import { Form, SwitchSetting } from "@slotform/react-ui/components/setting";
import { Switch, SwitchRow } from "@slotform/react-ui/components/switch";
import { useState } from "react";
import { refuse, Sheet } from "./sheet.tsx";

export default {
	title: "Components/Switch",
	parameters: { layout: "fullscreen" },
};

export const Usual = () => {
	const [on, setOn] = useState(true);
	const [off, setOff] = useState(false);
	return (
		<Sheet>
			<Group title="As a row">
				<SwitchRow icon="Bell" title="Notifications" on={on} onChange={setOn} />
				<SwitchRow
					icon="Moon"
					title="Quiet at night"
					line="From 22:00 to 07:00, only what is urgent."
					on={off}
					onChange={setOff}
				/>
			</Group>
			<Group title="As a row that opens something">
				<SwitchRow
					icon="House"
					title="House"
					line="Lights, climate, doors and scenes"
					on={on}
					onChange={setOn}
					onOpen={() => {}}
				/>
			</Group>
			<Group title="At the end of a row">
				<ControlRow icon="Lightbulb" title="Ceiling light">
					<Switch label="Ceiling light" on={on} onChange={setOn} />
				</ControlRow>
			</Group>
			<Form>
				<SwitchSetting label="May be empty" on={off} onChange={setOff} />
				<SwitchSetting
					label="Sound"
					hint="It plays once, when the work is done."
					on={on}
					onChange={setOn}
				/>
			</Form>
		</Sheet>
	);
};

export const Failing = () => (
	<Sheet>
		<Group title="It goes back when the change fails">
			<SwitchRow
				icon="Bell"
				title="Notifications"
				on={false}
				onChange={refuse}
			/>
		</Group>
	</Sheet>
);
