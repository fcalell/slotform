import { Form } from "@slotform/react-ui/components/form";
import type { Option } from "@slotform/ui-core/descriptors";
import type { FieldOption, FieldOptionGroup } from "@slotform/ui-core/form";
import type { State } from "@slotform/ui-core/roster";
import { expect, screen, waitFor } from "storybook/test";
import { api } from "../../app/lib/api.ts";
import type { Examples } from "../example.ts";
import { ANSWERED, hostOf } from "../host.ts";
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
		act={api.forms.alert.mutation()}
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

const submit = api.forms.submit.mutation();

const unanswered: typeof submit = {
	...submit,
	options: { ...submit.options, mutationFn: never },
};

const request = (act: typeof submit = submit) => (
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
		act={api.settings.save.mutation()}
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
		act={api.settings.save.mutation()}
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

const REPOS = {
	github: [
		{ value: "acme/web", label: "acme/web" },
		{ value: "acme/api", label: "acme/api" },
	],
	gitlab: [{ value: "acme/infra", label: "acme/infra" }],
};

const TOKEN = "glpat-never-echoed-4417";

const connect = () => (
	<>
		<Form
			act={api.forms.connect.mutation()}
			given={{ workspaceId: "acme" }}
			values={{ provider: "github" }}
			fields={{
				provider: { label: "Provider", control: "segments" },
				repo: {
					label: "Repository",
					options: (draft) => REPOS[draft.provider ?? "github"],
				},
				token: { label: "Access token", control: "secret" },
			}}
			submit={{ label: "Connect", done: "Connected" }}
		/>
		<Form
			act={api.forms.rename.mutation()}
			given={{ workspaceId: "acme" }}
			values={{ name: "Acme" }}
			fields={{ name: { label: "Workspace name" } }}
			submit={{ label: "Rename", done: "Renamed" }}
		/>
	</>
);

export const examples = {
	createKey: {
		rest: () => (
			<Form
				act={api.keys.create.mutation()}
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
	connect: {
		error: {
			render: connect,
			play: async ({ canvas, canvasElement, loaded, userEvent }) => {
				const host = hostOf(loaded);
				const name = await canvas.findByRole("textbox", {
					name: "Workspace name",
				});
				await userEvent.clear(name);
				await userEvent.type(name, "Acme Labs");
				await userEvent.click(
					canvas.getByRole("combobox", { name: /^Repository/ }),
				);
				await userEvent.click(
					await screen.findByRole("option", { name: "acme/web" }),
				);
				const token = canvas.getByLabelText("Access token");
				await userEvent.type(token, TOKEN);
				await userEvent.click(canvas.getByRole("radio", { name: /gitlab/i }));
				const repo = canvas.getByRole("combobox", { name: /^Repository/ });
				await waitFor(() => expect(repo).not.toHaveTextContent("acme/web"));
				await userEvent.click(canvas.getByRole("button", { name: "Connect" }));
				await waitFor(
					() =>
						expect(
							canvas.getByRole("combobox", { name: /^Repository/ }),
						).toHaveFocus(),
					ANSWERED,
				);
				await expect(
					canvas.getByRole("combobox", { name: /^Repository/ }),
				).toHaveAttribute("aria-invalid", "true");
				await expect(token).toHaveAttribute("type", "password");
				await expect(token).toHaveValue(TOKEN);
				await expect(canvasElement.textContent).not.toContain(TOKEN);
				for (const node of await host.ax())
					await expect(
						`${node.name} ${node.description} ${node.value}`,
					).not.toContain(TOKEN);
				await expect(name).toHaveValue("Acme Labs");
				await expect(
					canvas.getByRole("button", { name: "Rename" }),
				).toBeEnabled();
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
