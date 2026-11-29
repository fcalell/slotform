import { Table } from "@slotform/react-ui/components/table";
import type { TableColumn } from "@slotform/ui-core/descriptors";
import type { Tone } from "@slotform/ui-core/tokens";
import type { Examples } from "../example.ts";
import { readIn } from "../reads.ts";

interface Deploy {
	id: string;
	commit: string;
	project: string;
	state: Tone;
	at: string;
}

interface Member {
	id: string;
	name: string;
	email: string;
	role: string;
	team: string;
}

const DEPLOYS: readonly Deploy[] = [
	{
		id: "dpl_8f2a",
		commit: "Move billing webhooks onto the queue",
		project: "api",
		state: "running",
		at: "2026-11-29T18:42:00Z",
	},
	{
		id: "dpl_8f1c",
		commit: "Fix the invoice total when a coupon expires mid-cycle",
		project: "billing",
		state: "done",
		at: "2026-11-29T15:10:00Z",
	},
	{
		id: "dpl_8e97",
		commit: "Raise the image cache to 30 days",
		project: "web",
		state: "failed",
		at: "2026-11-28T09:25:00Z",
	},
	{
		id: "dpl_8e40",
		commit: "Add the audit log export",
		project: "api",
		state: "done",
		at: "2026-11-26T11:03:00Z",
	},
];

const DEPLOY_COLUMNS: TableColumn<Deploy>[] = [
	{ key: "commit", label: "Commit", sortable: true, cell: (d) => d.commit },
	{ key: "project", label: "Project", cell: (d) => d.project },
	{
		key: "state",
		label: "Status",
		kind: "status",
		cell: (d) => ({ tone: d.state }),
	},
	{
		key: "at",
		label: "Started",
		kind: "age",
		sortable: true,
		cell: (d) => d.at,
	},
];

const DEPLOY_ROW = { id: (d: Deploy) => d.id };

const DEPLOY_COLUMNS_WITH_ID: TableColumn<Deploy>[] = [
	...DEPLOY_COLUMNS,
	{
		key: "id",
		label: "Deploy ID",
		kind: "source",
		hidden: true,
		cell: (d) => d.id,
	},
];

const MEMBERS: readonly Member[] = [
	{
		id: "mem_1",
		name: "Ada Okafor",
		email: "ada@acme.dev",
		role: "Owner",
		team: "Platform",
	},
	{
		id: "mem_2",
		name: "Lucas Moreau",
		email: "lucas@acme.dev",
		role: "Admin",
		team: "Billing",
	},
	{
		id: "mem_3",
		name: "Mei Tanaka",
		email: "mei@acme.dev",
		role: "Member",
		team: "Web",
	},
];

const MEMBER_COLUMNS: TableColumn<Member>[] = [
	{ key: "name", label: "Name", sortable: true, cell: (m) => m.name },
	{ key: "email", label: "Email", kind: "source", cell: (m) => m.email },
	{
		key: "role",
		label: "Role",
		kind: "chip",
		family: "neutral",
		cell: (m) => m.role,
	},
	{ key: "team", label: "Team", cell: (m) => m.team },
];

const MEMBER_ROW = { id: (m: Member) => m.id };

const OWNER_KEPT = (m: Member) =>
	m.role === "Owner" ? "The owner cannot be removed." : undefined;

const NO_DEPLOYS = {
	sentence: "Nothing has been deployed yet.",
	act: { label: "Open projects", href: "/projects" },
};

export const examples = {
	deploys: {
		rest: () => (
			<Table
				columns={DEPLOY_COLUMNS}
				items={DEPLOYS}
				row={DEPLOY_ROW}
				empty={NO_DEPLOYS}
				onOpen={() => {}}
			/>
		),
		selected: () => (
			<Table
				columns={DEPLOY_COLUMNS}
				items={DEPLOYS}
				row={DEPLOY_ROW}
				empty={NO_DEPLOYS}
				selected="dpl_8f1c"
				onOpen={() => {}}
			/>
		),
		loading: () => (
			<Table
				columns={DEPLOY_COLUMNS}
				items={readIn("table/deploys", "loading", DEPLOYS, [])}
				row={DEPLOY_ROW}
				empty={NO_DEPLOYS}
				onOpen={() => {}}
			/>
		),
		empty: () => (
			<Table
				columns={DEPLOY_COLUMNS}
				items={readIn("table/deploys", "empty", DEPLOYS, [])}
				row={DEPLOY_ROW}
				empty={NO_DEPLOYS}
				onOpen={() => {}}
			/>
		),
		error: () => (
			<Table
				columns={DEPLOY_COLUMNS}
				items={readIn("table/deploys", "error", DEPLOYS, [])}
				row={DEPLOY_ROW}
				empty={NO_DEPLOYS}
				onOpen={() => {}}
			/>
		),
	},
	deploysColumns: {
		rest: {
			render: () => (
				<Table
					columns={DEPLOY_COLUMNS_WITH_ID}
					items={DEPLOYS}
					row={DEPLOY_ROW}
					empty={NO_DEPLOYS}
					onOpen={() => {}}
				/>
			),
			play: async ({ canvas, userEvent }) => {
				const columns = canvas.queryByRole("button", { name: "Columns" });
				if (columns) await userEvent.click(columns);
			},
		},
	},
	members: {
		rest: () => (
			<Table
				columns={MEMBER_COLUMNS}
				items={MEMBERS}
				row={MEMBER_ROW}
				choose={{ chosen: [], onChange: () => {}, blocked: OWNER_KEPT }}
			/>
		),
		selected: () => (
			<Table
				columns={MEMBER_COLUMNS}
				items={MEMBERS}
				row={MEMBER_ROW}
				choose={{
					chosen: ["mem_2", "mem_3"],
					onChange: () => {},
					blocked: OWNER_KEPT,
				}}
			/>
		),
	},
} satisfies Examples;
