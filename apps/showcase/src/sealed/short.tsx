import { ButtonText } from "@slotform/react-ui/components/button";
import { ControlRow, Group } from "@slotform/react-ui/components/row";
import { seal } from "@slotform/react-ui/lib/sealed";
import { useState } from "react";

function Short() {
	const [on, setOn] = useState(true);
	return (
		<Group title="Living room">
			<ControlRow
				icon="Lightbulb"
				title="Ceiling light"
				line={on ? "On since 18:20" : "Off"}
			>
				<ButtonText
					label={on ? "Turn off" : "Turn on"}
					onAct={() => setOn(!on)}
				/>
			</ControlRow>
		</Group>
	);
}

seal(<Short />, () => {});
