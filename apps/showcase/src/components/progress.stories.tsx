import { Progress, Working } from "@slotform/react-ui/components/progress";
import { Group, Row } from "@slotform/react-ui/components/row";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Progress",
	parameters: { layout: "fullscreen" },
};

export const Usual = () => (
	<Sheet>
		<Group title="How far it is">
			{[0, 0.25, 0.6, 1].map((value) => (
				<Row
					key={value}
					icon={<Progress value={value} />}
					title="Compare heat pumps"
					fact={`${value * 100}%`}
				/>
			))}
		</Group>
		<Group title="Its end is not known">
			<Row icon={<Working />} title="Back up the photos" fact="12 min" />
		</Group>
	</Sheet>
);
