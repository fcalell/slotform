import { Filters } from "@slotform/react-ui/components/filters";
import { Pick, PickOne } from "@slotform/react-ui/components/pick";
import { Search } from "@slotform/react-ui/components/search";
import { Form, Part, Setting } from "@slotform/react-ui/components/setting";
import { useState } from "react";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Filters",
	parameters: { layout: "fullscreen" },
};

const SPACES = ["All spaces", "Personal", "Work"];

export const Usual = () => {
	const [space, setSpace] = useState("Work");
	const [find, setFind] = useState("insurance");
	return (
		<Sheet>
			<div className="relative flex items-center gap-1 text-ink-2">
				<div className="min-w-0 flex-1">
					<Search label="Search" value={find} onChange={setFind} />
				</div>
				<Filters
					choices={[
						{
							label: "Space",
							options: SPACES,
							value: space,
							onChange: setSpace,
						},
					]}
					used={space === "All spaces" ? 0 : 1}
					found="Show 12"
					onClear={() => setSpace("All spaces")}
				/>
			</div>
		</Sheet>
	);
};

export const Lists = () => {
	const [space, setSpace] = useState("Work");
	const [model, setModel] = useState("m3");
	return (
		<Sheet>
			<Part title="Where it runs">
				<Setting label="Space" hint="It cannot be moved later.">
					<PickOne
						label="Space"
						options={SPACES}
						value={space}
						onChange={setSpace}
					/>
				</Setting>
				<Setting label="Model" wrong="This model is switched off.">
					<Pick
						label="Model"
						value={`Model ${model.slice(1)}`}
						chosen={[model]}
						onPick={setModel}
						groups={[
							{
								title: "Fast",
								options: Array.from({ length: 12 }, (_, index) => ({
									id: `m${index + 1}`,
									title: `Model ${index + 1}`,
									line: "Quick answers",
									locked: index === 5,
								})),
							},
						]}
					/>
				</Setting>
			</Part>
			<Form>
				<Setting label="Nothing chosen">
					<PickOne label="Space" options={SPACES} onChange={() => {}} />
				</Setting>
			</Form>
		</Sheet>
	);
};
