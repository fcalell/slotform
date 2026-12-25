import { Pane } from "@slotform/react-ui/components/old/pane";
import { Section } from "@slotform/react-ui/components/old/section";
import { Stats } from "@slotform/react-ui/components/old/stats";
import { Toolbar } from "@slotform/react-ui/components/old/toolbar";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import type { AppRouter } from "../../../../.slotform/worker";
import { act } from "../../lib/act.ts";
import { api } from "../../lib/api.ts";

export const Route = createFileRoute("/_app/releases")({
	component: Releases,
});

type Stage = NonNullable<AppRouter["releases"]["list"]["__input"]["stage"]>;

const STAGES: readonly Stage[] = ["review", "staging", "production"];

function Releases() {
	const [stage, setStage] = useState<Stage | null>(null);
	const [q, setQ] = useState("");
	const quota = api.releases.quota.query();
	const stages = api.releases.stages.query();
	const shipped = api.releases.shipped.query();
	const rolledBack = api.releases.rolledBack.query();
	const releases = api.releases.list.query(stage ? { stage } : {});
	return (
		<Pane
			acts={[
				{
					key: "promote",
					primary: true,
					icon: "ArrowUpRight",
					label: "Promote",
					blocked: quota.select((q) =>
						q.left === 0 ? "No promotions left this month." : undefined,
					),
					onAct: act,
					done: "Promoted",
				},
			]}
			more={[
				{
					key: "promote-all",
					label: "Promote everything in review",
					blocked: quota.select((q) =>
						q.left < 3 ? `Needs 3 promotions, ${q.left} left.` : undefined,
					),
					onAct: act,
				},
			]}
		>
			<Section title="This week">
				<Stats
					items={[
						{
							label: "Shipped",
							value: shipped.select((s) => s.count),
							href: "/deploys",
						},
						{ label: "Rolled back", value: rolledBack.select((s) => s.count) },
						{
							label: "Promotions left",
							value: quota.select((q) => q.left),
							line: quota.select((q) => `Resets on ${q.resets}.`),
						},
					]}
				/>
			</Section>
			<Toolbar
				search={{ value: q, onChange: setQ, placeholder: "Search releases" }}
				filters={[
					{
						label: "Stage",
						options: STAGES.map((value) => ({
							value,
							label: value[0]?.toUpperCase() + value.slice(1),
							description: stages.select((all) => {
								const count =
									all.find((one) => one.value === value)?.count ?? 0;
								return `${count} ${count === 1 ? "release" : "releases"}`;
							}),
						})),
						value: stage,
						onChange: (next) => setStage(next as Stage | null),
					},
				]}
			/>
			<Section
				title="Releases"
				items={releases.select((rows) =>
					rows
						.filter((release) =>
							release.name.toLowerCase().includes(q.toLowerCase()),
						)
						.map((release) => ({
							key: release.id,
							title: release.name,
							meta: [release.stage],
							status: { tone: release.state },
						})),
				)}
				empty={{ sentence: "No release in this stage." }}
			/>
		</Pane>
	);
}
