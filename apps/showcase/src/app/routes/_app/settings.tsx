import { preload } from "@slotform/query/preload";
import { useMutation, useRefresh } from "@slotform/query/tanstack-query";
import { Banner } from "@slotform/react-ui/components/old/banner";
import { Form } from "@slotform/react-ui/components/old/form";
import { Pane } from "@slotform/react-ui/components/old/pane";
import { Section } from "@slotform/react-ui/components/old/section";
import { toast } from "@slotform/react-ui/lib/toast";
import { createFileRoute } from "@tanstack/react-router";
import { act } from "../../lib/act.ts";
import { api } from "../../lib/api.ts";
import { REGIONS } from "../../lib/regions.ts";

export const Route = createFileRoute("/_app/settings")({
	loader: ({ context }) =>
		preload(
			context.queryClient,
			api.settings.general.query(),
			api.devices.list.query(),
			api.webhooks.list.query(),
		),
	component: Settings,
});

const DIGESTS = [
	{ value: "day", label: "Daily" },
	{ value: "week", label: "Weekly" },
	{ value: "month", label: "Monthly" },
] as const;

const IMAGES = [
	{ value: "node-24", label: "Node 24", line: "Current, the default" },
	{ value: "node-22", label: "Node 22", line: "Active LTS" },
	{ value: "node-20", label: "Node 20", line: "Maintenance LTS" },
	{ value: "bun-1", label: "Bun 1.3" },
	{ value: "deno-2", label: "Deno 2.5" },
	{ value: "python-3", label: "Python 3.13" },
	{ value: "go-1", label: "Go 1.25" },
] as const;

function Settings() {
	const refresh = useRefresh();
	const workspace = api.settings.general.query();
	const endpoints = api.webhooks.list.query();
	const paired = api.devices.list.query();
	const unpair = useMutation(api.devices.unpair.mutation());
	return (
		<Pane
			acts={[
				{
					key: "refresh",
					icon: "RefreshCw",
					label: "Refresh",
					onAct: () => refresh(workspace),
				},
			]}
		>
			<Section
				title="Webhooks"
				description="Where Acme posts deploy events."
				items={endpoints.select((rows) =>
					rows.map((each) => ({
						key: each.id,
						leading: { icon: "Webhook" as const },
						title: each.name,
						line: each.url,
						facts: [each.added],
						act: {
							icon: "Trash2" as const,
							label: `Remove ${each.name}`,
							destructive: true,
							confirm: {
								title: `Remove ${each.name}?`,
								sentence: "Acme stops posting deploy events to it at once.",
							},
							onAct: act,
							done: `${each.name} removed`,
						},
					})),
				)}
				empty={{
					sentence: "No endpoint is set up. Add one to get deploy events.",
					act: { label: "Add endpoint", onAct: act },
				}}
			/>
			<Section
				title="General"
				description="How the workspace appears to its members."
			>
				<Form
					act={api.settings.save.mutation()}
					commit="field"
					values={workspace}
					submit={{ done: "Settings saved" }}
					fields={{
						name: { label: "Workspace name" },
						slug: {
							label: "Workspace URL",
							locked:
								"Only owners change the address: links already shared stop resolving.",
						},
						about: { label: "Description", control: "prose" },
						region: { label: "Default region", options: REGIONS },
					}}
				/>
			</Section>
			<Section title="Email" description="What the workspace tells you about.">
				<Form
					act={api.settings.save.mutation()}
					commit="field"
					values={{ failed: true, weekly: false, digest: "week", threshold: 5 }}
					submit={{ done: "Settings saved" }}
					fields={{
						failed: {
							label: "Failed deploys",
							description: "An email the moment a deploy fails.",
						},
						weekly: {
							label: "Weekly summary",
							description: "Every Monday, deploys and usage.",
						},
						digest: {
							label: "Digest",
							description: "How often the digest arrives.",
							options: DIGESTS,
						},
						threshold: { label: "Error rate alert" },
					}}
				/>
			</Section>
			<Section
				title="Devices"
				description="Phones paired with the Acme app get deploy alerts there."
				items={paired.select((devices) =>
					devices.map((device) => ({
						key: device,
						leading: { icon: "Smartphone" as const },
						title: device,
						facts: ["Paired Sep 12"],
						more: [
							{
								key: "unpair",
								label: "Unpair",
								icon: "Unlink" as const,
								destructive: true,
								onAct: async () => {
									await unpair({ name: device });
									toast(`${device} unpaired`);
								},
							},
						],
					})),
				)}
			/>
			<Section title="Builds" description="What every deploy builds on.">
				<Banner
					tone="attention"
					sentence="Build images change on Oct 12: Node 20 leaves the list."
					act={{ label: "Read more", onAct: act }}
				/>
				<Form
					act={api.settings.save.mutation()}
					commit="field"
					values={{ image: "node-24" }}
					submit={{ done: "Settings saved" }}
					fields={{
						image: {
							label: "Build image",
							description: "New deploys build on it; running ones keep theirs.",
							options: IMAGES,
						},
					}}
				/>
			</Section>
		</Pane>
	);
}
