import {
	type WeekDay,
	type WeekEvent,
	WeekHead,
	WeekHours,
} from "@slotform/react-ui/components/week";
import { useState } from "react";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Week",
	parameters: { layout: "fullscreen" },
};

const DAYS: WeekDay[] = [
	{
		key: "thu",
		name: "Thursday 13 May",
		short: "Thu",
		number: 13,
		today: true,
	},
	{ key: "fri", name: "Friday 14 May", short: "Fri", number: 14 },
	{ key: "sat", name: "Saturday 15 May", short: "Sat", number: 15 },
];

const at = (hours: number, minutes = 0) => hours * 60 + minutes;

const EVENTS: WeekEvent[] = [
	{
		key: "standup",
		title: "Standup",
		day: "thu",
		from: at(8),
		to: at(8, 30),
		look: "over",
		href: "#standup",
	},
	{
		key: "test",
		title: "Eye test",
		day: "thu",
		from: at(10, 30),
		to: at(11, 30),
		href: "#test",
	},
	{
		key: "review",
		title: "Quarterly review",
		day: "thu",
		from: at(10),
		to: at(12),
		look: "asked",
		href: "#review",
	},
	{
		key: "party",
		title: "Garden party",
		day: "sat",
		from: at(14),
		to: at(17),
		href: "#party",
	},
	{
		key: "trip",
		title: "School trip",
		day: "fri",
		from: 0,
		to: at(24),
		whole: true,
		href: "#trip",
	},
];

export const Usual = () => (
	<Sheet>
		<div>
			<WeekHead days={DAYS} events={EVENTS} />
			<WeekHours days={DAYS} events={EVENTS} now={at(9, 5)} />
		</div>
	</Sheet>
);

export const Changed = () => {
	const [events, setEvents] = useState(
		EVENTS.map((event) => ({ ...event, moves: event.look === undefined })),
	);
	return (
		<Sheet>
			<div>
				<WeekHead days={DAYS} events={events} />
				<WeekHours
					days={DAYS}
					events={events}
					now={at(9, 5)}
					onNew={(day, from) =>
						setEvents([
							...events,
							{
								key: `new-${events.length}`,
								title: "New event",
								day,
								from,
								to: Math.min(at(24), from + 60),
								moves: true,
								href: "#new",
							},
						])
					}
					onMove={(key, day, from) =>
						setEvents(
							events.map((event) =>
								event.key === key
									? { ...event, day, from, to: from + event.to - event.from }
									: event,
							),
						)
					}
				/>
			</div>
		</Sheet>
	);
};
