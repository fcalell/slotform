import { Group, Row } from "@slotform/react-ui/components/row";
import { Stone } from "@slotform/react-ui/components/stone";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Stone",
	parameters: { layout: "fullscreen" },
};

export const Usual = () => (
	<Sheet>
		<Group title="Waits for the person">
			<Row
				icon={<Stone />}
				title="Approve the reply to Marta"
				weight="strong"
			/>
		</Group>
		<Group title="The answer is on its way">
			<Row
				icon={<Stone hollow />}
				title="Buy the train tickets"
				fact="Sending"
				weight="strong"
			/>
		</Group>
	</Sheet>
);
