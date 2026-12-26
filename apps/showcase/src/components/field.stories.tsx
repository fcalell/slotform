import {
	FileBox,
	FileField,
	Label,
	OneTimeCode,
	Password,
	TextBox,
} from "@slotform/react-ui/components/field";
import type { FileItem } from "@slotform/react-ui/components/files";
import { Part, Setting } from "@slotform/react-ui/components/setting";
import { useState } from "react";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Field",
	parameters: { layout: "fullscreen" },
};

const nothing = () => {};

export const Usual = () => {
	const [name, setName] = useState("Harbour Studio");
	const [about, setAbout] = useState(
		"Answers the first mail of a customer, and asks when it is not sure of the date or the price.",
	);
	const [amount, setAmount] = useState("40");
	const [pass, setPass] = useState("correct horse");
	return (
		<Sheet>
			<Part title="Text">
				<Setting label="Name">
					<TextBox value={name} onSave={setName} />
				</Setting>
				<Setting label="Empty">
					<TextBox value="" placeholder="Sure of it" onSave={nothing} />
				</Setting>
				<Setting label="Strong">
					<TextBox strong value={name} onSave={setName} />
				</Setting>
				<Setting label="Command">
					<TextBox mono value="pnpm check" onSave={nothing} />
				</Setting>
				<Setting label="Several lines">
					<TextBox long value={about} onSave={setAbout} />
				</Setting>
				<Setting label="Amount">
					<TextBox
						unit="€"
						value={amount}
						wrong={(text) =>
							Number.isNaN(Number(text)) ? "Write a number." : undefined
						}
						onSave={setAmount}
					/>
				</Setting>
				<Setting label="Wrong" wrong="This name is taken.">
					<TextBox value={name} onSave={setName} />
				</Setting>
				<Setting label="Password" hint="At least 12 characters.">
					<Password value={pass} onChange={setPass} />
				</Setting>
			</Part>
		</Sheet>
	);
};

export const Codes = () => {
	const [code, setCode] = useState("482");
	return (
		<Sheet>
			<Part title="One-time code">
				<Setting label="Code">
					<OneTimeCode
						label="Code"
						length={6}
						value={code}
						onChange={setCode}
					/>
				</Setting>
				<Setting label="Wrong code" wrong="This code does not work.">
					<OneTimeCode
						wrong
						label="Wrong code"
						length={6}
						value="482913"
						onChange={nothing}
					/>
				</Setting>
			</Part>
		</Sheet>
	);
};

const FILES: [string, FileItem][] = [
	["Chosen", { id: "1", name: "contract-2027.pdf", fact: "1.2 MB" }],
	["Uploading", { id: "2", name: "floor-plan.pdf", fact: "3.4 MB", at: 0.62 }],
	[
		"Too large",
		{
			id: "3",
			name: "tour.mov",
			fact: "820 MB",
			wrong: "820 MB, the limit is 50 MB",
		},
	],
	[
		"Not uploaded",
		{
			id: "4",
			name: "meter.csv",
			fact: "64 KB",
			wrong: "Not uploaded",
			onRetry: nothing,
		},
	],
];

export const Files = () => {
	const [file, setFile] = useState<FileItem>();
	return (
		<Sheet>
			<Part title="File">
				<Setting label="Contract">
					<FileField
						label="Contract"
						limit="PDF, up to 50 MB"
						file={file}
						onFile={({ name }) => setFile({ id: name, name, fact: "Chosen" })}
						onRemove={() => setFile(undefined)}
					/>
				</Setting>
				<Setting label="Wake word">
					<FileBox
						label="Wake word"
						name={file?.name}
						onFile={({ name }) => setFile({ id: name, name, fact: "Chosen" })}
					/>
				</Setting>
				{FILES.map(([label, one]) => (
					<Setting key={label} label={label}>
						<FileField
							label={label}
							limit=""
							file={one}
							onFile={nothing}
							onRemove={nothing}
						/>
					</Setting>
				))}
			</Part>
		</Sheet>
	);
};

export const Labels = () => {
	const [labels, setLabels] = useState(["Urgent", "Garden", "Before summer"]);
	return (
		<Sheet>
			<Part title="Labels">
				<div className="flex flex-wrap gap-2">
					<Label text="Draft" />
					<Label text="Version 4" />
					{labels.map((label) => (
						<Label
							key={label}
							text={label}
							onRemove={() => setLabels(labels.filter((one) => one !== label))}
						/>
					))}
				</div>
			</Part>
		</Sheet>
	);
};
