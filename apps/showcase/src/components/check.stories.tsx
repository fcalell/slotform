import { Checkbox, CheckboxRow } from "@slotform/react-ui/components/check";
import { Group } from "@slotform/react-ui/components/row";
import { Part } from "@slotform/react-ui/components/setting";
import { useState } from "react";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Check",
	parameters: { layout: "fullscreen" },
};

export const Usual = () => {
	const [chosen, setChosen] = useState(["orders"]);
	const check = (id: string) => ({
		on: chosen.includes(id),
		onChange: (on: boolean) =>
			setChosen(on ? [...chosen, id] : chosen.filter((one) => one !== id)),
	});
	return (
		<Sheet>
			<Part title="Several choices" rows>
				<CheckboxRow
					title="Orders"
					line="New, changed and sent"
					{...check("orders")}
				/>
				<CheckboxRow title="Returns" {...check("returns")} />
				<CheckboxRow title="Payments" disabled {...check("payments")} />
			</Part>
			<Group title="Boxes alone">
				<div className="flex gap-8 p-3">
					<Checkbox label="Off" {...check("off")} />
					<Checkbox label="On" {...check("orders")} />
					<Checkbox label="Some" some {...check("some")} />
					<Checkbox label="Cannot be chosen" disabled {...check("no")} />
				</div>
			</Group>
		</Sheet>
	);
};
