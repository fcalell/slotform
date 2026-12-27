import { Order } from "@slotform/react-ui/components/order";
import { Row } from "@slotform/react-ui/components/row";
import { Part } from "@slotform/react-ui/components/setting";
import { useState } from "react";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Order",
	parameters: { layout: "fullscreen" },
};

const NAMES: Record<string, string> = {
	first: "The first",
	second: "The second",
	local: "On this computer",
};

export const Usual = () => {
	const [ids, setIds] = useState<readonly string[]>(Object.keys(NAMES));
	return (
		<Sheet>
			<Part title="Order" note="Tried from the top">
				<Order
					label="Order"
					ids={ids}
					nameOf={(id) => NAMES[id] ?? id}
					onOrder={setIds}
				>
					{(id) => <span className="text-body text-ink">{NAMES[id]}</span>}
				</Order>
			</Part>
			<Part title="Without numbers">
				<Order
					plain
					label="Order in the menu"
					ids={ids}
					nameOf={(id) => NAMES[id] ?? id}
					onOrder={setIds}
				>
					{(id) => <Row icon="FileText" title={NAMES[id] ?? id} fact="Shown" />}
				</Order>
			</Part>
		</Sheet>
	);
};
