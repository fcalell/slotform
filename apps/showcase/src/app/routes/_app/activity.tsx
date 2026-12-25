import {
	BarChart,
	type BarRegions,
} from "@slotform/react-ui/components/old/bar-chart";
import { Pane } from "@slotform/react-ui/components/old/pane";
import { Section } from "@slotform/react-ui/components/old/section";
import { createFileRoute } from "@tanstack/react-router";
import type { AppRouter } from "../../../../.slotform/worker";
import { api } from "../../lib/api.ts";

export const Route = createFileRoute("/_app/activity")({
	component: Activity,
});

type Week = AppRouter["activity"]["weeks"]["__output"][number];
type Hour = AppRouter["activity"]["hours"]["__output"][number];

const WEEK: BarRegions<Week> = {
	key: (week) => week.week,
	value: (week) => week.count,
	label: (week) => week.week,
};

const HOUR: BarRegions<Hour> = {
	key: (hour) => hour.hour,
	value: (hour) => hour.count,
	label: (hour) => hour.hour,
};

function Activity() {
	const weeks = api.activity.weeks.query();
	const hours = api.activity.hours.query();
	return (
		<Pane>
			<Section
				title="By week"
				description="Tasks closed per week, 1 to 24."
				read={weeks}
			>
				<BarChart
					label="Tasks closed per week"
					items={weeks}
					bar={WEEK}
					unit="tasks"
				/>
			</Section>
			<Section
				title="By hour"
				description="Tasks closed per time of day."
				read={hours}
			>
				<BarChart
					label="Tasks closed per time of day"
					items={hours}
					bar={HOUR}
					unit="tasks"
				/>
			</Section>
		</Pane>
	);
}
