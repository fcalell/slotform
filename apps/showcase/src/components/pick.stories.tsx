import { ButtonIcon } from "@slotform/react-ui/components/button";
import {
	Pick,
	PickFrom,
	PickMore,
	PickOne,
	SelectRow,
	SelectRowMulti,
	turned,
} from "@slotform/react-ui/components/pick";
import { ControlRow, Group } from "@slotform/react-ui/components/row";
import { Part, Setting } from "@slotform/react-ui/components/setting";
import { useState } from "react";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Pick",
	parameters: { layout: "fullscreen" },
};

const ROOMS = [
	{ id: "kitchen", title: "Kitchen", icon: "House", line: "Ground floor" },
	{ id: "study", title: "Study", icon: "House", line: "First floor" },
] as const;

export const Fields = () => {
	const [room, setRoom] = useState("kitchen");
	const [speed, setSpeed] = useState("Fast");
	const chosen = ROOMS.find(({ id }) => id === room);
	return (
		<Sheet>
			<Part title="Fields">
				<Setting label="Room">
					<Pick
						label="Room"
						icon={chosen?.icon}
						value={chosen?.title}
						line={chosen?.line}
						groups={[{ options: ROOMS }]}
						chosen={[room]}
						onPick={setRoom}
					/>
				</Setting>
				<Setting label="Speed">
					<PickOne
						label="Speed"
						options={["Slow", "Usual", "Fast"]}
						value={speed}
						onChange={setSpeed}
					/>
				</Setting>
			</Part>
		</Sheet>
	);
};

export const Rows = () => {
	const [keep, setKeep] = useState("1 year");
	const [shown, setShown] = useState(["home"]);
	return (
		<Sheet>
			<Group title="In a row">
				<SelectRow
					icon="Clock"
					title="Kept for"
					line="Anything older is deleted."
					note="What is deleted cannot be restored."
					options={["90 days", "1 year", "Always"]}
					value={keep}
					onChange={setKeep}
				/>
				<SelectRowMulti
					icon="Eye"
					title="Shows"
					options={[
						{
							id: "home",
							title: "Home",
							line: "It is the only one that is left.",
							locked: shown.length === 1 && shown[0] === "home",
						},
						{ id: "office", title: "Office" },
					]}
					values={shown}
					onChange={setShown}
				/>
			</Group>
		</Sheet>
	);
};

export const Adding = () => {
	const [rooms, setRooms] = useState(["kitchen"]);
	return (
		<Sheet>
			<Part title="Rooms" rows>
				{ROOMS.filter(({ id }) => rooms.includes(id)).map(
					({ id, title, icon }) => (
						<ControlRow key={id} icon={icon} title={title}>
							<ButtonIcon
								icon="X"
								label={`Remove ${title}`}
								onAct={() => setRooms(rooms.filter((one) => one !== id))}
							/>
						</ControlRow>
					),
				)}
				<PickMore
					many
					title="Add a room"
					label="Rooms"
					groups={[{ options: ROOMS }]}
					chosen={rooms}
					onPick={(id) =>
						setRooms(
							turned(
								ROOMS.map((one) => one.id),
								rooms,
								id,
							),
						)
					}
				/>
			</Part>
		</Sheet>
	);
};

const FILES = [
	{ id: "plan", title: "Garden plan.pdf", fact: "1.2 MB", icon: "FileText" },
	{ id: "list", title: "Plant list.csv", fact: "14 KB", icon: "FileText" },
] as const;

export const From = () => {
	const [files, setFiles] = useState<readonly string[]>([]);
	const [words, setWords] = useState("");
	return (
		<Sheet>
			<Group title="Files">
				<div className="flex h-96 items-start justify-end">
					<PickFrom
						icon="Paperclip"
						label="Attach"
						sources={[
							{
								key: "device",
								icon: "FolderOpen",
								title: "From this device",
								line: "Choose a file or a photo",
								onAct: () => setFiles([]),
							},
							{
								key: "library",
								icon: "Library",
								title: "From your Library",
								line: "Choose files that you saved",
								list: {
									label: "From your Library",
									find: "Search your files",
									many: true,
									groups: [
										{
											options: FILES.filter(({ title }) =>
												title.toLowerCase().includes(words.toLowerCase()),
											),
										},
									],
									chosen: files,
									onFind: setWords,
									onPick: (id) =>
										setFiles(
											turned(
												FILES.map((one) => one.id),
												files,
												id,
											),
										),
								},
							},
						]}
					/>
				</div>
			</Group>
		</Sheet>
	);
};
