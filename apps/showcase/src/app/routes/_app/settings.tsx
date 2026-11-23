import { preload } from "@slotform/query/preload";
import { useMutation, useQueryClient } from "@slotform/query/tanstack-query";
import { Banner } from "@slotform/react-ui/components/banner";
import { Form } from "@slotform/react-ui/components/form";
import { Pane } from "@slotform/react-ui/components/pane";
import { Section } from "@slotform/react-ui/components/section";
import { toast } from "@slotform/react-ui/lib/toast";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { act } from "../../lib/act.ts";
import { orpc } from "../../lib/api.ts";
import { REGIONS } from "../../lib/regions.ts";

export const Route = createFileRoute("/_app/settings")({
	loader: ({ context }) =>
		preload(
			context.queryClient,
			orpc.settings.general.read(),
			orpc.devices.list.read(),
			orpc.webhooks.list.read(),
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

// Every group is a `Form` that commits by field: a setting sends itself as it
// is changed, and `settings.save` takes one key at a time.
function Settings() {
	const queryClient = useQueryClient();
	// The workspace's general settings as the server holds them: General's
	// fields paint while they load, follow the read, and again on Refresh.
	const workspace = orpc.settings.general.read();
	// The status page's domain as typed: its act's label is long, so on a
	// narrow line it stands under the field, whole.
	const [domain, setDomain] = useState("");
	// The fallback domain as typed, opened on an address the field refuses (a
	// scheme): its refusal stands under the field, between it and the act that
	// wrapped under it, and not under the act.
	const [fallback, setFallback] = useState("https://status.acme.app");
	// Each endpoint's URL is its line, as wide as the owner wrote it.
	const endpoints = orpc.webhooks.list.read();
	const paired = orpc.devices.list.read();
	const unpair = useMutation(
		orpc.devices.unpair.mutationOptions({
			meta: { skipAutoInvalidation: true },
			onSuccess: (_none, { name }) =>
				queryClient.setQueryData(orpc.devices.list.queryKey(), (all) =>
					all?.filter((each) => each !== name),
				),
		}),
	);
	return (
		<Pane
			acts={[
				{
					icon: "RefreshCw",
					label: "Refresh",
					onAct: () =>
						queryClient.invalidateQueries({
							queryKey: workspace.options.queryKey,
						}),
				},
			]}
		>
			<Section
				title="Webhooks"
				description="Where Acme posts deploy events."
				items={endpoints.at((rows) =>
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
				title="Status page"
				description="Where your customers read whether Acme is up."
				items={[
					{
						key: "domain",
						leading: { icon: "Globe" },
						title: "Custom domain",
						entry: {
							label: "Status page domain",
							field: { value: domain, onChange: setDomain },
							placeholder: "status.acme.app",
							act: { label: "Use this custom domain", onAct: act },
						},
					},
					{
						key: "fallback",
						leading: { icon: "Globe" },
						title: "Fallback domain",
						entry: {
							label: "Fallback status page domain",
							field: { value: fallback, onChange: setFallback },
							placeholder: "status.acme.app",
							act: { label: "Use this fallback domain", onAct: act },
							error: /^https?:\/\//.test(fallback)
								? "Enter the domain alone, with no https://."
								: undefined,
						},
					},
				]}
			/>
			<Section
				title="General"
				description="How the workspace appears to its members."
			>
				<Form
					act={orpc.settings.save}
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
					act={orpc.settings.save}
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
				items={paired.at((devices) =>
					devices.map((device) => ({
						key: device,
						leading: { icon: "Smartphone" as const },
						title: device,
						facts: ["Paired Sep 12"],
						more: [
							{
								label: "Unpair",
								icon: "Unlink" as const,
								destructive: true,
								onAct: async () => {
									await unpair.mutateAsync({ name: device });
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
					act={orpc.settings.save}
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
