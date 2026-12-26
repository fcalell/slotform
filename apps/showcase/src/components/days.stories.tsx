import { DayPick, Days } from "@slotform/react-ui/components/days";
import { Part, Setting } from "@slotform/react-ui/components/setting";
import { useState } from "react";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Days",
	parameters: { layout: "fullscreen" },
};

const TODAY = "2027-05-13";
const BUSY = new Set(["2027-05-11", "2027-05-13", "2027-05-14", "2027-05-22"]);

export const Month = () => {
	const [day, setDay] = useState(TODAY);
	return (
		<Sheet>
			<Days value={day} today={TODAY} busy={BUSY} onChange={setDay} />
		</Sheet>
	);
};

export const Folded = () => {
	const [day, setDay] = useState("2027-05-14");
	const [seen, setSeen] = useState("");
	return (
		<Sheet>
			<Days
				folds
				value={day}
				today={TODAY}
				busy={BUSY}
				onSee={(from, days) => setSeen(`${days} days from ${from}`)}
				onChange={setDay}
			/>
			<p className="text-ink-2 text-small">{seen}</p>
		</Sheet>
	);
};

export const Field = () => {
	const [day, setDay] = useState("2027-05-22");
	const [open, setOpen] = useState<string>();
	return (
		<Sheet>
			<Part title="Fields">
				<Setting label="Day">
					<DayPick value={day} today={TODAY} onChange={setDay} />
				</Setting>
				<Setting label="Reminder">
					<DayPick
						value={open}
						empty="None"
						today={TODAY}
						none={{ label: "No day", onNone: () => setOpen(undefined) }}
						onChange={setOpen}
					/>
				</Setting>
				<Setting label="Until" wrong="It ends before it starts.">
					<DayPick value="2027-05-10" today={TODAY} onChange={() => {}} />
				</Setting>
			</Part>
			<div className="h-96" />
		</Sheet>
	);
};
