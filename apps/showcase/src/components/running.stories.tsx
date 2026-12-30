import { Group } from "@slotform/react-ui/components/row";
import {
	type Running,
	RunningMark,
	RunningStrip,
} from "@slotform/react-ui/components/running";
import { refuse, Sheet, wait } from "./sheet.tsx";

export default {
	title: "Components/Running",
	parameters: { layout: "fullscreen" },
};

const open = () => {};

const PLACES: readonly (Running & { state: string })[] = [
	{
		icon: "Speaker",
		name: "Kitchen",
		title: "Listening in the kitchen",
		state: "Listening",
	},
	{
		icon: "Laptop",
		name: "Studio computer",
		title: "Thinking on Studio computer",
		state: "Thinking",
	},
	{
		icon: "Smartphone",
		name: "Phone with a name that is far too long for its line",
		title: "Talking on Phone",
		state: "Talking",
	},
];

const end = { label: "End", onAct: open };
const here = { label: "Talk here", onAct: open };

export const Marks = () => (
	<Sheet>
		<Group title="At the end of a line">
			{PLACES.map((place) => (
				<span key={place.icon} className="flex h-11 max-w-44 items-center">
					<RunningMark running={place} />
				</span>
			))}
		</Group>
	</Sheet>
);

export const Strips = () => (
	<Sheet>
		<Group title="In a message field">
			{PLACES.map((place) => (
				<div key={place.icon} className="rounded-xl bg-surface p-0.5">
					<RunningStrip
						running={place}
						state={place.state}
						end={end}
						here={here}
					/>
				</div>
			))}
		</Group>
		<Group title="It is brought here, or that fails">
			{[wait, refuse].map((onAct) => (
				<div key={onAct.name} className="rounded-xl bg-surface p-0.5">
					<RunningStrip
						running={{
							icon: "Speaker",
							name: "Kitchen",
							title: "Listening in the kitchen",
						}}
						state="Listening"
						end={{ ...end, onAct }}
						here={{ ...here, onAct }}
					/>
				</div>
			))}
		</Group>
	</Sheet>
);
