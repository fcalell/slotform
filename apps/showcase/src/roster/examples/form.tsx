import { Form, type FormProps } from "@slotform/react-ui/components/form";
import type { Option } from "@slotform/ui-core/descriptors";
import type {
	FieldOption,
	FieldOptionGroup,
	ProcedureCall,
} from "@slotform/ui-core/form";
import type { State } from "@slotform/ui-core/roster";
import { orpc } from "../../app/lib/api.ts";
import type { Examples } from "../example.ts";
import { never, readIn } from "../reads.ts";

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

const OWNERS: FieldOptionGroup<string>[] = [
	{
		label: "Platform",
		options: [
			{ value: "ana", label: "Ana Ruiz" },
			{ value: "ben", label: "Ben Okafor" },
		],
	},
	{
		label: "Storefront",
		options: [
			{ value: "chen", label: "Chen Wei" },
			{ value: "dana", label: "Dana Holt" },
		],
	},
];

const HOURS: FieldOption<{ from: number; to: number }>[] = [
	{
		value: { from: 9, to: 17 },
		label: "Working hours",
		line: "09:00 to 17:00",
	},
	{ value: { from: 0, to: 24 }, label: "Around the clock" },
];

const alert = (via: "email" | "webhook") => (
	<Form
		act={orpc.forms.alert}
		given={{ workspaceId: "acme" }}
		values={{ via, hours: { from: 9, to: 17 } }}
		fields={{
			via: { label: "Send by", control: "segments" },
			url: {
				label: "Webhook URL",
				control: "mono",
				when: (draft) => draft.via === "webhook",
			},
			owner: { label: "Owner", options: OWNERS },
			hours: { label: "When", options: HOURS },
		}}
		submit={{ label: "Save alert", done: "Alert saved" }}
	/>
);

const ENDPOINTS = [
	{ id: "hook-1", name: "Deploy bot", url: "https://hooks.acme.app/deploys" },
];

const unanswered = {
	...orpc.forms.submit,
	mutationOptions: () => ({
		...orpc.forms.submit.mutationOptions(),
		mutationFn: never,
	}),
};

const request = (
	act: FormProps<
		ProcedureCall & Pick<typeof orpc.forms.submit, "call">
	>["act"] = orpc.forms.submit,
) => (
	<Form
		act={act}
		given={{ workspaceId: "acme" }}
		values={{
			title: "Raise the checkout timeout",
			why: "Checkout times out under the Friday peak.",
			kind: "change",
			density: "full",
			seats: 4,
			urgent: true,
			channels: ["email"],
		}}
		fields={{
			title: { label: "Title" },
			why: { label: "Why", control: "prose" },
			kind: { label: "Kind", control: "segments" },
			density: { label: "Density", control: "list" },
			seats: { label: "Seats" },
			urgent: { label: "Urgent" },
			channels: { label: "Channels" },
		}}
		submit={{ label: "Send request", done: "Request sent" }}
	/>
);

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
	request: {
		rest: () => request(),
		error: {
			render: () => request(),
			play: async ({ canvas, userEvent }) => {
				const seats = await canvas.findByRole("textbox", { name: "Seats" });
				await userEvent.clear(seats);
				await userEvent.type(seats, "4.5");
				await userEvent.click(
					canvas.getByRole("button", { name: "Send request" }),
				);
			},
		},
		pending: {
			render: () => request(unanswered),
			play: async ({ canvas, userEvent }) => {
				await userEvent.click(
					await canvas.findByRole("button", { name: "Send request" }),
				);
			},
		},
	},
	alert: { rest: () => alert("email") },
	alertWebhook: { rest: () => alert("webhook") },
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
