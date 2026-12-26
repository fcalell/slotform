import { Prove } from "@slotform/react-ui/components/confirm";
import { Group } from "@slotform/react-ui/components/row";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Confirm",
	parameters: { layout: "fullscreen" },
};

const nothing = () => {};

export const Usual = () => (
	<Sheet>
		<Group title="On this device">
			<Prove state="asking" onAgain={nothing} />
			<Prove
				state="asking"
				line="New codes replace the old ones."
				onAgain={nothing}
			/>
		</Group>
		<Group title="On the phone">
			<Prove
				state="asking"
				by="phone"
				line="This computer cannot ask for a fingerprint or a password. Open the app on your phone, and confirm there until 09:10."
				onAgain={nothing}
			/>
		</Group>
		<Group title="Failed">
			<Prove state="failed" onAgain={nothing} />
			<Prove
				state="failed"
				kept="The codes you have still work."
				onAgain={nothing}
			/>
		</Group>
	</Sheet>
);
