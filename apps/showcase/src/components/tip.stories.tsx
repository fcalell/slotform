import { Avatar } from "@slotform/react-ui/components/avatar";
import { Group } from "@slotform/react-ui/components/row";
import { Tip } from "@slotform/react-ui/components/tip";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Tip",
	parameters: { layout: "fullscreen" },
};

export const Usual = () => (
	<Sheet>
		<Group title="Shown while the pointer is over it">
			<div className="flex gap-4 pt-12">
				<Tip text="Ana Costa">
					<Avatar name="Ana Costa" />
				</Tip>
				<Tip text="Mira Lang, on the laptop">
					<Avatar name="Mira Lang" />
				</Tip>
			</div>
		</Group>
	</Sheet>
);
