import { Form } from "@slotform/react-ui/components/form";
import type { Option } from "@slotform/ui-core/descriptors";
import type { State } from "@slotform/ui-core/roster";
import { orpc } from "../../app/lib/api.ts";
import type { Examples } from "../example.ts";
import { readIn } from "../reads.ts";

interface Workspace {
	name: string;
	slug: string;
	about: string;
	region: "fra" | "iad" | "sin";
}

const WORKSPACE: Workspace = {
	name: "Acme",
	slug: "acme",
	about: "The storefront, its API and the jobs that keep them fed.",
	region: "fra",
};

const REGIONS: Option<Workspace["region"]>[] = [
	{ value: "fra", label: "Frankfurt, eu-central-1" },
	{ value: "iad", label: "Washington, us-east-1" },
	{ value: "sin", label: "Singapore, ap-southeast-1" },
];

const ENDPOINTS = [
	{ id: "hook-1", name: "Deploy bot", url: "https://hooks.acme.app/deploys" },
];

const OWNERS_ONLY = "Only owners change workspace settings.";

const workspace = (state: State, locked?: string) => (
	<Form
		act={orpc.settings.save}
		commit="field"
		values={readIn("form/workspace", state, WORKSPACE, WORKSPACE)}
		submit={{ done: "Settings saved" }}
		fields={{
			name: { label: "Workspace name", locked },
			slug: {
				label: "Workspace URL",
				locked:
					locked ??
					"Only owners change the address: links already shared stop resolving.",
			},
			about: { label: "Description", control: "prose", locked },
			region: { label: "Default region", options: REGIONS, locked },
		}}
	/>
);

const notifications = (state: State) => (
	<Form
		act={orpc.settings.save}
		commit="field"
		values={{ failed: true, weekly: false, digest: "week" }}
		read={readIn("form/notifications", state, ENDPOINTS, [])}
		empty={{
			sentence: "Add an email or a webhook before you choose what Acme sends.",
			act: { label: "Add endpoint", onAct: () => {} },
		}}
		fields={{
			failed: { label: "Failed deploys" },
			weekly: { label: "Weekly usage report" },
			digest: {
				label: "Digest",
				options: [
					{ value: "day", label: "Daily" },
					{ value: "week", label: "Weekly" },
					{ value: "month", label: "Monthly" },
				],
			},
		}}
	/>
);

export const examples = {
	createKey: {
		rest: () => (
			<Form
				act={orpc.keys.create}
				values={{ scope: "read" }}
				fields={{
					name: { label: "Name" },
					scope: {
						label: "Scope",
						options: [
							{ value: "read", label: "Read" },
							{ value: "write", label: "Read and write" },
							{ value: "admin", label: "Admin" },
						],
					},
					token: {
						label: "Token",
						control: "secret",
						description: "Shown once; paste it where it is used.",
					},
					expires: {
						label: "Expires",
						options: [
							{ value: "day", label: "In a day" },
							{ value: "month", label: "In a month" },
							{ value: "year", label: "In a year" },
						],
						empty: "Never",
					},
					note: { label: "Note", control: "prose" },
				}}
				submit={{ label: "Create key", done: "Key created" }}
			/>
		),
	},
	workspace: {
		rest: () => workspace("rest"),
		disabled: () => workspace("rest", OWNERS_ONLY),
		loading: () => workspace("loading"),
		error: () => workspace("error"),
		busy: () => workspace("busy"),
		stale: () => workspace("stale"),
		paused: () => workspace("paused"),
	},
	notifications: {
		rest: () => notifications("rest"),
		empty: () => notifications("empty"),
		loading: () => notifications("loading"),
	},
} satisfies Examples;
