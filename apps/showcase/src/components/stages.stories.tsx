import { Group } from "@slotform/react-ui/components/row";
import { Stages } from "@slotform/react-ui/components/stages";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Stages",
	parameters: { layout: "fullscreen" },
};

export const Usual = () => (
	<Sheet>
		<div className="grid gap-8 @min-[900px]/app:grid-cols-2 @min-[900px]/app:gap-12">
			<Group title="Stages">
				<Stages
					stages={[
						{ title: "Ordered", fact: "3 May", state: "done" },
						{ title: "Packed", fact: "4 May", state: "done" },
						{
							title: "On its way",
							fact: "Since 08:10",
							line: "It arrives today, between 14:00 and 16:00.",
							state: "now",
						},
						{ title: "Delivered", state: "later" },
					]}
				/>
			</Group>
			<Group title="Stages, ended early">
				<Stages
					stages={[
						{ title: "Ordered", fact: "3 May", state: "done" },
						{ title: "Packed", fact: "4 May", state: "done" },
						{
							title: "Returned",
							fact: "6 May",
							line: "Nobody was at the address.",
							state: "ended",
						},
					]}
				/>
			</Group>
		</div>
	</Sheet>
);
