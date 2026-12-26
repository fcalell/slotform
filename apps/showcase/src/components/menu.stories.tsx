import { Menu, type MenuItem } from "@slotform/react-ui/components/menu";
import { ControlRow, Group } from "@slotform/react-ui/components/row";
import { refuse, Sheet } from "./sheet.tsx";

export default {
	title: "Components/Menu",
	parameters: { layout: "fullscreen" },
};

const nothing = () => {};

const ITEMS: MenuItem[] = [
	{
		key: "archive",
		icon: "Archive",
		label: "Archive",
		line: "Keep it in the Library and start a new one.",
		onAct: nothing,
	},
	{
		key: "open",
		icon: "ExternalLink",
		label: "Open the page",
		href: "/home",
	},
	{
		key: "send",
		icon: "Send",
		label: "Send it again",
		line: "This one fails, and says so in a notice.",
		onAct: refuse,
	},
	{
		key: "clear",
		icon: "Eraser",
		label: "Clear",
		line: "Delete every message.",
		blocked: "There is nothing to delete.",
		onAct: nothing,
	},
];

export const Usual = () => (
	<Sheet>
		<Group title="Opens down">
			<ControlRow icon="FileText" title="Car insurance 2027">
				<Menu label="Actions for Car insurance 2027" items={ITEMS} />
			</ControlRow>
		</Group>
		<Group title="At the end of a bar">
			<div className="flex justify-end">
				<Menu edge label="More" items={ITEMS} />
			</div>
		</Group>
		<div className="h-60" />
		<Group title="Opens up">
			<ControlRow icon="FileText" title="At the foot">
				<Menu opens="up" label="Actions at the foot" items={ITEMS} />
			</ControlRow>
		</Group>
	</Sheet>
);
