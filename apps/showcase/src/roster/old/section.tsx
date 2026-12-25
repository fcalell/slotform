import { type Row, Section } from "@slotform/react-ui/components/old/section";
import type { State } from "@slotform/ui-core/roster";
import { BREAKPOINT_PX } from "@slotform/ui-core/tokens";
import { screen } from "storybook/test";
import type { Examples } from "../example.ts";
import { readIn } from "../reads.ts";

const MEMBERS: Row[] = [
	{
		key: "ana",
		leading: { avatar: { name: "Ana Ruiz" } },
		title: "Ana Ruiz",
		line: "ana@acme.app",
		facts: ["Owner"],
		act: {
			icon: "Trash2",
			label: "Remove Ana Ruiz",
			destructive: true,
			blocked: "The owner cannot be removed.",
			onAct: () => {},
		},
	},
	{
		key: "jonas",
		leading: { avatar: { name: "Jonas Becker" } },
		title: "Jonas Becker",
		line: "jonas.becker@acme.app",
		facts: ["Admin", "Platform"],
		act: {
			icon: "Trash2",
			label: "Remove Jonas Becker",
			destructive: true,
			confirm: {
				title: "Remove Jonas Becker?",
				sentence: "They lose access to every project in Acme at once.",
			},
			onAct: () => {},
		},
	},
	{
		key: "mei",
		leading: { avatar: { name: "Mei Tanaka" } },
		title: "Mei Tanaka",
		line: "mei@acme.app",
		facts: [{ tone: "waiting", label: "Pending" }, "Invited 2 d ago"],
		more: [
			{ key: "resend", label: "Resend invitation", onAct: () => {} },
			{
				key: "revoke",
				label: "Revoke invitation",
				destructive: true,
				onAct: () => {},
			},
		],
	},
];

const SUMMARY: Row[] = [
	{ label: "Commit", title: { code: "9f3c2ab", copy: true } },
	{ label: "Branch", title: "main", href: "#main" },
	{
		label: "Region",
		title: "Frankfurt, eu-central-1",
		act: { icon: "Pencil", label: "Change region", onAct: () => {} },
	},
	{ label: "Status", title: { tone: "done", label: "Ready" } },
	{ label: "Duration", title: "1 min 42 s" },
];

const PROJECTS: Row[] = [
	{
		key: "storefront",
		leading: { icon: "Folder" },
		title: "storefront",
		facts: [{ tone: "done", label: "Ready" }, "fra"],
		trailing: { age: "2026-11-29T09:12:00Z" },
		href: "#storefront",
	},
	{
		key: "api",
		leading: { icon: "Folder" },
		title: "api",
		facts: [{ tone: "running", label: "Building" }, "iad"],
		trailing: { age: "2026-11-29T10:40:00Z" },
		href: "#api",
	},
	{
		key: "jobs",
		leading: { icon: "Folder" },
		title: "nightly-jobs",
		facts: [{ warning: "Install failed" }, "sin"],
		trailing: { age: "2026-11-28T22:05:00Z" },
		href: "#jobs",
	},
];

const BANDS = [
	{ key: "production", label: "Production" },
	{ key: "preview", label: "Preview" },
];

const previews = (blocked?: string): Row[] => [
	{
		key: "acme.dev",
		group: "production",
		leading: { check: { checked: false, onChange: () => {}, blocked } },
		title: "acme.dev",
		facts: ["storefront"],
	},
	{
		key: "api.acme.dev",
		group: "production",
		leading: { check: { checked: false, onChange: () => {}, blocked } },
		title: "api.acme.dev",
		facts: ["api"],
	},
	{
		key: "pr-412.acme.dev",
		group: "preview",
		leading: { check: { checked: true, onChange: () => {} } },
		title: "pr-412.acme.dev",
		facts: ["storefront", "fix/cart-totals"],
	},
	{
		key: "pr-415.acme.dev",
		group: "preview",
		leading: { check: { checked: false, onChange: () => {} } },
		title: "pr-415.acme.dev",
		facts: ["api", "feat/rate-limits"],
	},
];

const members = (state: State) => (
	<Section
		title="Members"
		act={{ icon: "UserPlus", label: "Invite members", onAct: () => {} }}
		items={readIn("section/members", state, MEMBERS, [])}
		empty={{
			sentence: "Nobody else is in Acme yet.",
			act: { label: "Invite members", onAct: () => {} },
		}}
	/>
);

const projects = (selected?: string) => (
	<Section
		title="Projects"
		items={PROJECTS.map((row) => ({
			...row,
			selected: row.key === selected,
		}))}
	/>
);

export const examples = {
	members: {
		rest: () => members("rest"),
		loading: () => members("loading"),
		empty: () => members("empty"),
		error: () => members("error"),
		busy: () => members("busy"),
		stale: () => members("stale"),
		paused: () => members("paused"),
	},
	membersMore: {
		rest: {
			render: () => members("rest"),
			play: async ({ canvas, userEvent }) => {
				await userEvent.click(
					await canvas.findByRole("button", { name: "More Mei Tanaka" }),
				);
				await (innerWidth < BREAKPOINT_PX.tablet
					? screen.findByRole("dialog", { name: "Mei Tanaka" })
					: screen.findByRole("menu", { name: "More Mei Tanaka" }));
			},
		},
	},
	deploySummary: {
		rest: () => <Section title="Summary" items={SUMMARY} />,
	},
	projects: {
		rest: () => projects(),
		selected: () => projects("api"),
	},
	domains: {
		rest: () => (
			<Section
				title="Domains"
				description="Pick the domains to move to the new certificate."
				groups={BANDS}
				items={previews()}
			/>
		),
		disabled: () => (
			<Section
				title="Domains"
				description="Pick the domains to move to the new certificate."
				groups={BANDS}
				items={previews("Production domains move with the next release.")}
			/>
		),
	},
} satisfies Examples;
