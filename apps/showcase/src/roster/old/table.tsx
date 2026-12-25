import { Button } from "@slotform/react-ui/components/old/button";
import { Table } from "@slotform/react-ui/components/old/table";
import type { ChangeKind, TableColumn } from "@slotform/ui-core/descriptors";
import { BREAKPOINT_PX, type Tone } from "@slotform/ui-core/tokens";
import { useState } from "react";
import { expect, waitFor } from "storybook/test";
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

const ROSTER: readonly Member[] = Array.from({ length: 48 }, (_, at) => {
	const member = MEMBERS[at % MEMBERS.length] as Member;
	return {
		...member,
		id: `mem_r${at}`,
		name: `${member.name} ${at + 1}`,
		role: at === 0 ? "Owner" : member.role === "Owner" ? "Member" : member.role,
	};
});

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

interface Setting {
	id: string;
	name: string;
	before: string | null;
	after: string | null;
	plan: string;
	state: Tone;
	at: string;
	key: string;
	size: number;
	note: string;
	warning?: string;
	change?: ChangeKind;
}

const SETTINGS: readonly Setting[] = [
	{
		id: "set_region",
		name: "Primary region",
		before: "Frankfurt",
		after: "Dublin",
		plan: "Team",
		state: "running",
		at: "2026-06-02T10:00:00Z",
		key: "region.primary",
		size: 3,
		note: "Moves every new deploy to the Dublin edge once the change set publishes",
		change: "changed",
	},
	{
		id: "set_cache",
		name: "Image cache",
		before: null,
		after: "30 days",
		plan: "Pro",
		state: "done",
		at: "2026-03-14T08:30:00Z",
		key: "cache.images",
		size: 1280,
		note: "Long-lived assets",
		change: "added",
		warning: "Purges on the next deploy",
	},
	{
		id: "set_logs",
		name: "Request logs",
		before: "7 days",
		after: null,
		plan: "Team",
		state: "failed",
		at: "2025-12-01T16:45:00Z",
		key: "logs.requests",
		size: 42,
		note: "Retention drops to the plan's floor",
		change: "removed",
	},
];

const SETTING_COLUMNS: TableColumn<Setting>[] = [
	{ key: "name", label: "Setting", sortable: true, cell: (s) => s.name },
	{
		key: "value",
		label: "Value",
		kind: "change",
		cell: (s) => ({ before: s.before, after: s.after }),
	},
	{
		key: "plan",
		label: "Plan",
		kind: "chip",
		family: "teal",
		cell: (s) => s.plan,
	},
	{
		key: "state",
		label: "Rollout",
		kind: "status",
		cell: (s) => ({ tone: s.state }),
	},
	{ key: "at", label: "Changed", kind: "age", cell: (s) => s.at },
	{ key: "key", label: "Key", kind: "source", cell: (s) => s.key },
	{
		key: "size",
		label: "Size",
		kind: "number",
		sortable: true,
		cell: (s) => s.size,
	},
	{ key: "note", label: "Note", wrap: true, cell: (s) => s.note },
];

const SETTING_ROW = {
	id: (s: Setting) => s.id,
	warning: (s: Setting) => s.warning,
	change: (s: Setting) => s.change,
	act: (s: Setting) => ({
		icon: "Undo2" as const,
		label: `Revert ${s.name}`,
		onAct: () => {},
	}),
	more: (s: Setting) => [
		{ key: "copy", label: `Copy ${s.key}`, onAct: () => {} },
	],
};

function TickedMembers() {
	const [chosen, setChosen] = useState<string[]>([]);
	return (
		<Table
			columns={MEMBER_COLUMNS}
			items={MEMBERS}
			row={MEMBER_ROW}
			choose={{ chosen, onChange: setChosen, blocked: OWNER_KEPT }}
		/>
	);
}

function NarrowedMembers() {
	const [chosen, setChosen] = useState<string[]>([]);
	const [narrow, setNarrow] = useState(false);
	return (
		<div>
			<Button
				act="secondary"
				label={narrow ? "Widen the region" : "Narrow the region"}
				onAct={() => setNarrow((was) => !was)}
			/>
			<div style={{ width: narrow ? 320 : "100%" }}>
				<Table
					columns={MEMBER_COLUMNS}
					items={ROSTER}
					row={MEMBER_ROW}
					choose={{ chosen, onChange: setChosen, blocked: OWNER_KEPT }}
				/>
			</div>
		</div>
	);
}

const firstTicked = () =>
	Array.from(
		document.querySelectorAll<HTMLInputElement>("input[type=checkbox]"),
	).find((box) => box.checked && !box.disabled);

const rowTop = (id: string) =>
	(
		document.querySelector(`[data-row="${CSS.escape(id)}"]`)?.closest("tr") ??
		document.querySelector(`[data-row="${CSS.escape(id)}"]`)
	)?.getBoundingClientRect().top ?? Number.NaN;

const nextFrame = () =>
	new Promise((done) =>
		requestAnimationFrame(() => requestAnimationFrame(done)),
	);

const intoGrid = async (tab: () => Promise<void>) => {
	for (let step = 0; step < 8; step++) {
		await tab();
		if (document.activeElement instanceof HTMLTableCellElement) return;
	}
};

const NO_DEPLOYS = {
	sentence: "Nothing has been deployed yet.",
	act: { label: "Open projects", href: "/projects" },
};

export const examples = {
	fit: {
		selected: {
			render: () => <NarrowedMembers />,
			play: async ({ canvas, canvasElement, userEvent }) => {
				if (canvasElement.offsetWidth < BREAKPOINT_PX.tablet) return;
				await userEvent.click(
					canvas
						.getByRole("columnheader", { name: /Name/ })
						.querySelector("button") ??
						canvas.getByRole("columnheader", { name: /Name/ }),
				);
				await waitFor(() =>
					expect(
						canvas.getByRole("columnheader", { name: /Name/ }),
					).toHaveAttribute("aria-sort"),
				);
				const sorted = canvas
					.getByRole("columnheader", { name: /Name/ })
					.getAttribute("aria-sort");
				const boxes = canvas
					.getAllByRole("checkbox")
					.filter((box) => !(box as HTMLInputElement).disabled);
				await userEvent.click(boxes[1] as HTMLElement);
				const ticked =
					firstTicked()?.closest("[data-key],tr,[role=row]")?.textContent ?? "";
				const reading =
					canvasElement.querySelectorAll("tr[aria-rowindex]")[12] ?? null;
				const subject =
					reading?.querySelector("[data-row]")?.getAttribute("data-row") ?? "";
				reading?.scrollIntoView({ block: "start" });
				await nextFrame();
				const offset = rowTop(subject);
				expect(scrollY).toBeGreaterThan(0);
				const narrow = canvas.getByRole("button", {
					name: "Narrow the region",
				});
				narrow.focus({ preventScroll: true });
				await userEvent.click(narrow);
				await waitFor(() => expect(canvas.queryByRole("grid")).toBeNull());
				await nextFrame();
				expect(Math.abs(rowTop(subject) - offset)).toBeLessThan(2);
				await waitFor(() => expect(firstTicked()).toBeDefined());
				expect(
					document.querySelectorAll(
						"input[type=checkbox]:checked:not(:disabled)",
					).length,
				).toBe(1);
				await userEvent.click(
					canvas.getByRole("button", { name: "Widen the region" }),
				);
				await waitFor(() => expect(canvas.getByRole("grid")).toBeDefined());
				await nextFrame();
				expect(Math.abs(rowTop(subject) - offset)).toBeLessThan(2);
				expect(
					canvas
						.getByRole("columnheader", { name: /Name/ })
						.getAttribute("aria-sort"),
				).toBe(sorted);
				const back =
					firstTicked()?.closest("[data-key],tr,[role=row]")?.textContent ?? "";
				expect(back).toBe(ticked);
			},
		},
	},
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
	settings: {
		rest: () => (
			<Table
				columns={SETTING_COLUMNS}
				items={SETTINGS}
				row={SETTING_ROW}
				current="set_logs"
				onOpen={() => {}}
			/>
		),
		selected: () => (
			<Table
				columns={SETTING_COLUMNS}
				items={SETTINGS}
				row={SETTING_ROW}
				selected="set_cache"
				onOpen={() => {}}
			/>
		),
	},
	deploysSorted: {
		rest: {
			render: () => (
				<Table
					columns={DEPLOY_COLUMNS}
					items={DEPLOYS}
					row={DEPLOY_ROW}
					empty={NO_DEPLOYS}
					onOpen={() => {}}
				/>
			),
			play: async ({ canvas, userEvent }) => {
				const head = canvas.queryByRole("button", { name: "Started" });
				if (head) await userEvent.click(head);
			},
		},
	},
	deploysCursor: {
		focus: {
			render: () => (
				<Table
					columns={DEPLOY_COLUMNS}
					items={DEPLOYS}
					row={DEPLOY_ROW}
					empty={NO_DEPLOYS}
					onOpen={() => {}}
				/>
			),
			play: async ({ userEvent }) => {
				await intoGrid(() => userEvent.tab());
				await userEvent.keyboard("{ArrowDown}{ArrowRight}");
			},
		},
	},
	membersRange: {
		selected: {
			render: () => <TickedMembers />,
			play: async ({ userEvent }) => {
				await intoGrid(() => userEvent.tab());
				await userEvent.keyboard("{Shift>}{ArrowDown}{ArrowDown}{/Shift}");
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
