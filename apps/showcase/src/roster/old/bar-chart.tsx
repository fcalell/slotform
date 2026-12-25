import {
	BarChart,
	type BarRegions,
} from "@slotform/react-ui/components/old/bar-chart";
import { expect, waitFor } from "storybook/test";
import type { Examples } from "../example.ts";
import { hostOf } from "../host.ts";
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

const QUARTER: Day[] = Array.from({ length: 90 }, (_, at) => {
	const day = new Date(Date.UTC(2026, 8, 1 + at)).toISOString().slice(0, 10);
	return { day, at: day.slice(5), value: 40 + ((at * 37) % 110), parts: {} };
});

const READ = "2026-10-20";

interface Reading {
	hour: string;
	degrees: number | null;
}

const ROOM: Reading[] = [
	{ hour: "6am", degrees: 18.2 },
	{ hour: "7am", degrees: 18.6 },
	{ hour: "8am", degrees: null },
	{ hour: "9am", degrees: 0 },
	{ hour: "10am", degrees: 20.4 },
	{ hour: "11am", degrees: 21 },
	{ hour: "12pm", degrees: 20.8 },
];

const BY_READING: BarRegions<Reading> = {
	key: (reading) => reading.hour,
	value: (reading) => reading.degrees,
	label: (reading) => reading.hour,
};

interface Counted {
	day: string;
	at: string;
	value: number | null;
}

const COUNTED: Counted[] = MINUTES.map((day) => ({
	day: day.day,
	at: day.at,
	value: day.at === "Wed" ? null : day.value,
}));

const COUNTED_BAR: BarRegions<Counted> = {
	key: (day) => day.day,
	value: (day) => day.value,
	at: (day) => day.at,
	selected: (day) => day.at === "Wed",
};

const cellsOf = (canvas: HTMLElement, row: string) => {
	const named = [...canvas.querySelectorAll("tr")].find(
		(one) => one.querySelector("th")?.textContent === row,
	);
	return [...(named?.querySelectorAll("td") ?? [])].map(
		(cell) => cell.textContent,
	);
};

const quarter = () => (
	<BarChart
		label="Build minutes per day this quarter"
		items={QUARTER}
		bar={{
			...PER_DAY,
			selected: (day) => day.day === READ,
			partial: undefined,
		}}
		unit="minutes"
	/>
);

export const examples = {
	quarterRead: {
		selected: {
			render: quarter,
			play: async ({ canvasElement, loaded }) => {
				const host = hostOf(loaded);
				const wide = innerWidth;
				const across = wide >= 768 ? 320 : 1920;
				const scroller = canvasElement.querySelector<HTMLElement>(
					'[role="group"][tabindex="0"]',
				);
				await expect(scroller).not.toBeNull();
				const shown = () => {
					const chosen = canvasElement.querySelectorAll("[data-selected]");
					if (chosen.length !== 1 || !scroller) return false;
					const view = scroller.getBoundingClientRect();
					const at = (chosen[0] as Element).getBoundingClientRect();
					return at.left >= view.left - 1 && at.right <= view.right + 1;
				};
				await waitFor(() => expect(shown()).toBe(true));
				for (const width of [across, wide, across, wide]) {
					await host.width(width);
					await waitFor(() => expect(shown()).toBe(true));
				}
			},
		},
	},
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
	missingReading: {
		rest: {
			render: () => (
				<BarChart
					label="Room temperature each hour this morning"
					items={ROOM}
					bar={BY_READING}
					unit="°C"
				/>
			),
			play: async ({ canvasElement }) => {
				await expect(cellsOf(canvasElement, "8am")).toEqual(["no reading"]);
				await expect(cellsOf(canvasElement, "9am")).toEqual(["0°C"]);
				await expect(
					canvasElement.querySelectorAll("[data-missing]"),
				).toHaveLength(1);
			},
		},
		selected: {
			render: () => (
				<BarChart
					label="Build minutes per day this week"
					items={COUNTED}
					bar={COUNTED_BAR}
					unit="minutes"
				/>
			),
			play: async ({ canvasElement }) => {
				const current = canvasElement.querySelector('tr[aria-current="true"]');
				await expect(current?.textContent).toBe("Wedno reading");
				await waitFor(() => expect(canvasElement.textContent).toContain("543"));
			},
		},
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
