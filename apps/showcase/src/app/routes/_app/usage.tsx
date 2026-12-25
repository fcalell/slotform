import { preload } from "@slotform/query/preload";
import {
	useMutation,
	useQuery,
	useScoped,
} from "@slotform/query/tanstack-query";
import {
	BarChart,
	type BarRegions,
} from "@slotform/react-ui/components/old/bar-chart";
import { Pane } from "@slotform/react-ui/components/old/pane";
import { Section } from "@slotform/react-ui/components/old/section";
import { Stats } from "@slotform/react-ui/components/old/stats";
import { Table } from "@slotform/react-ui/components/old/table";
import { toast } from "@slotform/react-ui/lib/toast";
import { confirm } from "@slotform/ui-core/react/confirm";
import { ScopeBoundary } from "@slotform/ui-core/react/scope";
import { createFileRoute } from "@tanstack/react-router";
import type { AppRouter } from "../../../../.slotform/worker";
import { api } from "../../lib/api.ts";

export const Route = createFileRoute("/_app/usage")({
	loader: ({ context }) =>
		preload(
			context.queryClient,
			api.usage.month.query(),
			api.usage.requests.query(),
			api.usage.minutes.query(),
			api.usage.cron.query(),
			api.auth.organization.list.query(),
		),
	component: Usage,
});

type Day = AppRouter["usage"]["requests"]["__output"][number];

const BAR: BarRegions<Day> = {
	key: (day) => day.day,
	value: (day) => day.value,
	parts: (day) => day.parts,
	at: (day) => day.at,
};

const METERS = [0, 1, 2];

function Usage() {
	const month = api.usage.month.query();
	const meters = month.select((each) => each.meters);
	const requests = api.usage.requests.query();
	const minutes = api.usage.minutes.query();
	const cron = api.usage.cron.query();
	const organizations = useQuery(api.auth.organization.list.query()).data;
	const team = organizations?.[0];
	const today = useQuery(minutes).data?.at(-1)?.day;
	const projects = useQuery(requests).data?.[0]?.parts;
	return (
		<Pane>
			<Section
				title="This month"
				description={month.select(
					(each) => `Team plan, resets on ${each.resets}.`,
				)}
				read={meters}
			>
				<Stats
					items={METERS.map((at) => ({
						label: meters.select((all) => all[at]?.label ?? ""),
						value: meters.select((all) => all[at]?.value ?? 0),
						bound: meters.select((all) => all[at]?.max ?? 0),
					}))}
				/>
			</Section>
			<Section
				title="Requests"
				description="Per day this week, by project."
				read={requests}
			>
				<BarChart
					label="Requests per day this week, by project"
					keys={projects && Object.keys(projects)}
					items={requests}
					bar={BAR}
					unit="requests"
				/>
			</Section>
			<Section
				title="Build minutes"
				folded={false}
				description="Per day, the last 30 days."
				read={minutes}
			>
				<BarChart
					label="Build minutes per day, the last 30 days"
					items={minutes}
					bar={{ ...BAR, partial: (day) => day.day === today }}
					unit="minutes"
				/>
			</Section>
			<Section title="Cron runs" description="Per day this week." read={cron}>
				<BarChart
					label="Cron runs per day this week"
					items={cron}
					bar={BAR}
					unit="runs"
				/>
			</Section>
			{team ? (
				<ScopeBoundary ids={{ organizationId: team.id }}>
					<Plan team={team.name} />
				</ScopeBoundary>
			) : (
				<Section
					title="Plan"
					description="Create an organization to choose its plan."
				/>
			)}
		</Pane>
	);
}

function Plan(props: { team: string }) {
	const scoped = useScoped(api);
	const plan = scoped.usage.plan.query({});
	const facts = plan.select((each) => [...each.facts, each.billed]);
	const upgrade = useMutation(scoped.usage.upgrade.mutation());
	return (
		<Section
			title="Plan"
			description={plan.select((each) =>
				each.name === "business"
					? `${props.team} is on Business.`
					: "What moving to Business changes.",
			)}
			read={facts}
			act={plan.select((each) => ({
				icon: "ArrowUpRight",
				label: "Move to Business",
				blocked:
					each.name === "business" ? `${props.team} is on Business` : undefined,
				onAct: () =>
					confirm({
						title: "Move to Business?",
						sentence: `The new limits apply at once. You are billed ${each.billed.values[1]}.`,
						act: {
							label: "Move to Business",
							onAct: async () => {
								await upgrade({ version: each.version });
								toast(`${props.team} is on Business`);
							},
						},
					}),
			}))}
		>
			<Table
				columns={[
					{ key: "fact", label: "Fact", cell: (fact) => fact.label },
					{
						key: "now",
						label: "Team, now",
						cell: (fact) => fact.values[0] ?? null,
					},
					{
						key: "business",
						label: "Business",
						cell: (fact) => fact.values[1] ?? null,
					},
				]}
				items={facts}
				row={{ id: (fact) => fact.label }}
			/>
		</Section>
	);
}
