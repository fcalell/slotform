import { Stats } from "@slotform/react-ui/components/stats";
import type { Examples } from "../example.ts";
import { readIn } from "../reads.ts";

const WEEK = { shipped: 42, rolledBack: 3, left: 7 };
const MONTH = { requests: 812_400, minutes: 2_310, seats: 18 };

export const examples = {
	thisWeek: {
		rest: () => (
			<Stats
				items={[
					{ label: "Shipped", value: WEEK.shipped, href: "/deploys" },
					{ label: "Rolled back", value: WEEK.rolledBack },
					{
						label: "Promotions left",
						value: WEEK.left,
						line: "Resets on Monday.",
					},
				]}
			/>
		),
		loading: () => (
			<Stats
				items={[
					{
						label: "Shipped",
						value: readIn("stats/shipped", "loading", WEEK.shipped, 0),
						href: "/deploys",
					},
					{
						label: "Rolled back",
						value: readIn("stats/rolled-back", "loading", WEEK.rolledBack, 0),
					},
					{
						label: "Promotions left",
						value: readIn("stats/left", "loading", WEEK.left, 0),
						line: "Resets on Monday.",
					},
				]}
			/>
		),
		error: () => (
			<Stats
				items={[
					{
						label: "Shipped",
						value: readIn("stats/shipped", "error", WEEK.shipped, 0),
						href: "/deploys",
					},
					{
						label: "Rolled back",
						value: readIn("stats/rolled-back", "error", WEEK.rolledBack, 0),
					},
					{
						label: "Promotions left",
						value: readIn("stats/left", "error", WEEK.left, 0),
						line: "Resets on Monday.",
					},
				]}
			/>
		),
	},
	usage: {
		rest: () => (
			<Stats
				items={[
					{ label: "Requests", value: MONTH.requests, bound: 1_000_000 },
					{
						label: "Build minutes",
						value: MONTH.minutes,
						bound: 3_000,
						mark: { value: 2_400 },
					},
					{ label: "Seats", value: MONTH.seats, bound: 25 },
				]}
			/>
		),
		loading: () => (
			<Stats
				items={[
					{
						label: "Requests",
						value: readIn("stats/requests", "loading", MONTH.requests, 0),
						bound: 1_000_000,
					},
					{
						label: "Build minutes",
						value: readIn("stats/minutes", "loading", MONTH.minutes, 0),
						bound: 3_000,
					},
					{
						label: "Seats",
						value: readIn("stats/seats", "loading", MONTH.seats, 0),
						bound: 25,
					},
				]}
			/>
		),
	},
	openTasks: {
		rest: () => (
			<Stats
				items={[
					{
						label: "Open tasks",
						value: 27,
						counts: [
							{ label: "Overdue", value: 4, href: "/tasks" },
							{ label: "Unassigned", value: 9, href: "/tasks" },
						],
					},
					{ label: "Median time to close", value: 3.5, unit: "days" },
				]}
			/>
		),
	},
} satisfies Examples;
