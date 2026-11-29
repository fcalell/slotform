import {
	BarChart,
	type BarRegions,
} from "@slotform/react-ui/components/bar-chart";
import type { Examples } from "../example.ts";
import { readIn } from "../reads.ts";

interface Day {
	day: string;
	at: string;
	value: number;
	parts: Record<string, number>;
}

interface Hour {
	hour: string;
	count: number;
}

const PROJECTS = ["api", "web", "billing"];

const REQUESTS: Day[] = [
	{
		day: "2026-11-23",
		at: "Mon",
		value: 108_700,
		parts: { api: 61_200, web: 38_100, billing: 9_400 },
	},
	{
		day: "2026-11-24",
		at: "Tue",
		value: 116_300,
		parts: { api: 64_800, web: 40_300, billing: 11_200 },
	},
	{
		day: "2026-11-25",
		at: "Wed",
		value: 123_800,
		parts: { api: 70_100, web: 42_900, billing: 10_800 },
	},
	{
		day: "2026-11-26",
		at: "Thu",
		value: 118_700,
		parts: { api: 66_400, web: 39_700, billing: 12_600 },
	},
	{
		day: "2026-11-27",
		at: "Fri",
		value: 104_000,
		parts: { api: 58_900, web: 35_200, billing: 9_900 },
	},
	{
		day: "2026-11-28",
		at: "Sat",
		value: 58_400,
		parts: { api: 31_500, web: 22_800, billing: 4_100 },
	},
	{
		day: "2026-11-29",
		at: "Sun",
		value: 35_600,
		parts: { api: 18_300, web: 14_600, billing: 2_700 },
	},
];

const BY_PROJECT: BarRegions<Day> = {
	key: (day) => day.day,
	value: (day) => day.value,
	parts: (day) => day.parts,
	at: (day) => day.at,
};

const MINUTES: Day[] = [
	{ day: "2026-11-23", at: "Mon", value: 96, parts: {} },
	{ day: "2026-11-24", at: "Tue", value: 128, parts: {} },
	{ day: "2026-11-25", at: "Wed", value: 141, parts: {} },
	{ day: "2026-11-26", at: "Thu", value: 117, parts: {} },
	{ day: "2026-11-27", at: "Fri", value: 152, parts: {} },
	{ day: "2026-11-28", at: "Sat", value: 38, parts: {} },
	{ day: "2026-11-29", at: "Sun", value: 12, parts: {} },
];

const PER_DAY: BarRegions<Day> = {
	key: (day) => day.day,
	value: (day) => day.value,
	at: (day) => day.at,
	partial: (day) => day.day === "2026-11-29",
};

const HOURS: Hour[] = [
	{ hour: "6am", count: 2 },
	{ hour: "8am", count: 9 },
	{ hour: "10am", count: 21 },
	{ hour: "12pm", count: 14 },
	{ hour: "2pm", count: 26 },
	{ hour: "4pm", count: 19 },
	{ hour: "6pm", count: 7 },
	{ hour: "8pm", count: 3 },
];

const BY_HOUR: BarRegions<Hour> = {
	key: (hour) => hour.hour,
	value: (hour) => hour.count,
	label: (hour) => hour.hour,
};

export const examples = {
	requestsByProject: {
		rest: () => (
			<BarChart
				label="Requests per day this week, by project"
				keys={PROJECTS}
				items={REQUESTS}
				bar={BY_PROJECT}
				unit="requests"
			/>
		),
		loading: () => (
			<BarChart
				label="Requests per day this week, by project"
				keys={PROJECTS}
				items={readIn("bar-chart/requests", "loading", REQUESTS, [])}
				bar={BY_PROJECT}
				unit="requests"
			/>
		),
		empty: () => (
			<BarChart
				label="Requests per day this week, by project"
				keys={PROJECTS}
				items={readIn("bar-chart/requests", "empty", REQUESTS, [])}
				bar={BY_PROJECT}
				unit="requests"
			/>
		),
		error: () => (
			<BarChart
				label="Requests per day this week, by project"
				keys={PROJECTS}
				items={readIn("bar-chart/requests", "error", REQUESTS, [])}
				bar={BY_PROJECT}
				unit="requests"
			/>
		),
	},
	buildMinutes: {
		rest: () => (
			<BarChart
				label="Build minutes per day this week"
				items={MINUTES}
				bar={PER_DAY}
				unit="minutes"
			/>
		),
	},
	tasksByHour: {
		rest: () => (
			<BarChart
				label="Tasks closed per time of day"
				items={HOURS}
				bar={BY_HOUR}
				unit={{ one: "task", other: "tasks" }}
			/>
		),
		empty: () => (
			<BarChart
				label="Tasks closed per time of day"
				items={readIn("bar-chart/hours", "empty", HOURS, [])}
				bar={BY_HOUR}
				unit={{ one: "task", other: "tasks" }}
			/>
		),
	},
} satisfies Examples;
