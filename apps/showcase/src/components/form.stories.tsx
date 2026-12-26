import { TextBox } from "@slotform/react-ui/components/field";
import {
	Between,
	CardNote,
	CardPart,
	ChoiceSetting,
	EditCard,
	EditRow,
	ListRow,
	ManySetting,
	TextList,
	TextRow,
	TextSetting,
	Weekdays,
} from "@slotform/react-ui/components/form";
import { Group } from "@slotform/react-ui/components/row";
import { Card, Part, Setting } from "@slotform/react-ui/components/setting";
import { useState } from "react";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Form",
	parameters: { layout: "fullscreen" },
};

const nothing = () => {};

const WEEK = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

export const Usual = () => {
	const [name, setName] = useState("Corner Shop");
	const [ends, setEnds] = useState("In 1 hour");
	const [speed, setSpeed] = useState("Fast");
	const [many, setMany] = useState(["Mail", "Files"]);
	const [days, setDays] = useState(["Mo", "Tu", "Fr"]);
	const [hosts, setHosts] = useState(["api.example.org"]);
	return (
		<Sheet>
			<Part title="Settings">
				<TextSetting
					label="Name"
					hint="Every device shows it."
					value={name}
					onChange={setName}
				/>
				<TextSetting
					label="Limit"
					unit="€"
					value="4o"
					wrong="Write an amount, such as 40 or 12.50."
					onChange={nothing}
				/>
				<ChoiceSetting
					label="Speed"
					options={["Slow", "Usual", "Fast"]}
					value={speed}
					onChange={setSpeed}
				/>
				<ChoiceSetting
					label="Ends"
					hint="More words than fit side by side."
					options={["In 1 hour", "Tonight at midnight", "When I stop it"]}
					value={ends}
					onChange={setEnds}
				/>
				<ManySetting
					label="May read"
					options={["Mail", "Files", "Calendar"]}
					values={many}
					onChange={setMany}
				/>
				<Setting label="Time">
					<Between>
						<TextBox label="From" value="22:00" onSave={nothing} />
						<TextBox label="To" value="07:00" onSave={nothing} />
					</Between>
				</Setting>
				<Setting label="Days">
					<Weekdays
						week={WEEK}
						days={days}
						nameOf={(day) => day}
						onChange={setDays}
					/>
				</Setting>
				<Setting label="Hosts">
					<TextList
						mono
						placeholder="docs.example.org"
						values={hosts}
						onChange={setHosts}
					/>
				</Setting>
			</Part>
			<Card>
				<TextSetting label="In a card" value={name} onChange={setName} />
			</Card>
		</Sheet>
	);
};

export const Rows = () => {
	const [name, setName] = useState("Kitchen");
	const [address, setAddress] = useState(
		"https://hooks.example.org/a-long-address/that-takes-its-own-line",
	);
	const [hosts, setHosts] = useState(["api.example.org", "cdn.example.org"]);
	return (
		<Sheet>
			<Group title="Edited in their place">
				<TextRow
					icon="House"
					title="Room"
					note="It is used when you speak of this room."
					value={name}
					wrong={(next) => (next === "" ? "Write a name." : undefined)}
					onSave={setName}
				/>
				<TextRow
					icon="Link"
					title="Address"
					note="It gets a link, never the content."
					mono
					long
					value={address}
					onSave={setAddress}
				/>
				<TextRow
					icon="SquareTerminal"
					title="Setup"
					value=""
					onSave={nothing}
				/>
				<ListRow
					icon="Globe"
					title="Network access"
					note="The only hosts that it can reach."
					none="None"
					placeholder="api.example.org"
					values={hosts}
					onChange={setHosts}
				/>
				<EditRow icon="KeyRound" title="Key" fact="Refused" tell="bad">
					{() => <CardNote>It was made on 12 May.</CardNote>}
				</EditRow>
			</Group>
		</Sheet>
	);
};

export const Opened = () => (
	<Sheet>
		<Group title="A card">
			<EditCard icon="Type" title="New value" onClose={nothing}>
				<CardNote>What the next step gets.</CardNote>
				<TextSetting
					label="Name"
					value=""
					placeholder="Sure of it"
					onChange={nothing}
				/>
				<CardPart>
					<TextList
						label="Choices"
						placeholder="Accept"
						values={["Yes", "No"]}
						onChange={nothing}
					/>
				</CardPart>
			</EditCard>
		</Group>
	</Sheet>
);
