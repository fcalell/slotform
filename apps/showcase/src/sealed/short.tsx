import { TextButton } from "@slotform/react-ui/components/button";
import { ControlRow, Group } from "@slotform/react-ui/components/row";
import { seal } from "@slotform/react-ui/lib/sealed";
import { useState } from "react";

function Short() {
	const [lent, setLent] = useState(true);
	return (
		<Group title="Drill">
			<ControlRow
				icon="Drill"
				title={lent ? "Anna has it" : "At home"}
				line="Since Monday"
			>
				<TextButton
					label={lent ? "It is back" : "Lend it"}
					onAct={() => setLent(!lent)}
				/>
			</ControlRow>
		</Group>
	);
}

seal(<Short />, () => {});
