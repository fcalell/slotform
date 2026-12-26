import { Icon } from "@slotform/react-ui/components/icon";
import { Group } from "@slotform/react-ui/components/row";
import { Segments } from "@slotform/react-ui/components/segments";
import { useState } from "react";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Segments",
	parameters: { layout: "fullscreen" },
};

export const Usual = () => {
	const [size, setSize] = useState<"phone" | "desktop">("phone");
	const [view, setView] = useState<"list" | "map">("map");
	return (
		<Sheet>
			<Group title="Usual">
				<Segments
					label="Size"
					options={[
						{ value: "phone", label: "Phone" },
						{ value: "desktop", label: "Desktop" },
					]}
					value={size}
					onChange={setSize}
				/>
			</Group>
			<Group title="Raised, with icons">
				<Segments
					raised
					label="View"
					options={[
						{ value: "list", name: "List", label: <Icon name="List" /> },
						{ value: "map", name: "Map", label: <Icon name="Workflow" /> },
					]}
					value={view}
					onChange={setView}
				/>
			</Group>
		</Sheet>
	);
};
