import { Icon, type IconProps } from "@slotform/react-ui/components/icon";
import { Group, Row } from "@slotform/react-ui/components/row";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Icon",
	parameters: { layout: "fullscreen" },
};

const SHOWN: { title: string; icons: (IconProps & { says: string })[] }[] = [
	{
		title: "Sizes",
		icons: [
			{ name: "FileText", size: "small", says: "Small" },
			{ name: "FileText", says: "Medium, beside text" },
			{ name: "FileText", size: "large", says: "Large" },
			{ name: "Upload", size: "drop", says: "Over a page" },
		],
	},
	{
		title: "States",
		icons: [
			{ name: "FileText", says: "The color of its text" },
			{ name: "FileText", tone: "ink", says: "Ink" },
			{ name: "Check", tone: "done", line: "strong", says: "Done" },
			{ name: "TriangleAlert", tone: "failed", says: "Failed" },
			{ name: "Fingerprint", tone: "live", says: "Running" },
		],
	},
	{
		title: "Lines",
		icons: [
			{ name: "Check", says: "Thin" },
			{ name: "Check", line: "strong", says: "Strong" },
			{ name: "Pause", solid: true, says: "Filled" },
		],
	},
];

export const Usual = () => (
	<Sheet>
		{SHOWN.map(({ title, icons }) => (
			<Group key={title} title={title}>
				{icons.map(({ says, ...icon }) => (
					<Row key={says} icon={<Icon {...icon} />} title={says} />
				))}
			</Group>
		))}
	</Sheet>
);
