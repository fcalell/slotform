import { Preview } from "@slotform/react-ui/components/preview";
import { Group, Row } from "@slotform/react-ui/components/row";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Preview",
	parameters: { layout: "fullscreen" },
};

const Page = ({ groups }: { groups: number }) =>
	["Coming up", "Papers", "Costs"].slice(0, groups).map((title) => (
		<Group key={title} title={title}>
			<Row icon="ClipboardCheck" title="Inspection" fact="Before 14 June" />
			<Row icon="Wrench" title="Service" fact="In 700 km" />
			<Row icon="ShieldCheck" title="Insurance" fact="Until 30 September" />
		</Group>
	));

export const Long = () => (
	<Sheet>
		<Preview>
			<Page groups={3} />
		</Preview>
	</Sheet>
);

export const Short = () => (
	<Sheet>
		<Preview>
			<Page groups={1} />
		</Preview>
	</Sheet>
);

export const Whole = () => (
	<Sheet>
		<Preview whole>
			<Page groups={3} />
		</Preview>
	</Sheet>
);
