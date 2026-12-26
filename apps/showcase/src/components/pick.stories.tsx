import { IconButton } from "@slotform/react-ui/components/button";
import {
	ManyRow,
	Pick,
	PickMore,
	PickOne,
	PickRow,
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
				<PickRow
					icon="Clock"
					title="Kept for"
					line="Anything older is deleted."
					note="What is deleted cannot be restored."
					options={["90 days", "1 year", "Always"]}
					value={keep}
					onChange={setKeep}
				/>
				<ManyRow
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
							<IconButton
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
