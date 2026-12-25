import { Rules } from "@slotform/react-ui/components/old/rules";
import type { Rule } from "@slotform/ui-core/descriptors";
import { useState } from "react";
import { expect, within } from "storybook/test";
import type { Examples } from "../example.ts";
import { axNode, hostOf, type PlayContext } from "../host.ts";

const TEAMS = [
	{ value: "platform", label: "acme/platform" },
	{ value: "billing", label: "acme/billing" },
	{ value: "contractors", label: "acme/contractors" },
];

const ROLES = [
	{ value: "admin", label: "Admin" },
	{ value: "member", label: "Member" },
	{ value: "viewer", label: "Viewer" },
];

const TEAM_ROLES: Rule[] = [
	{
		id: "platform",
		terms: {
			from: {
				pick: {
					label: "GitHub team",
					options: TEAMS,
					value: "platform",
					onChange: () => {},
				},
			},
			to: {
				pick: {
					label: "Role",
					options: ROLES,
					value: "admin",
					onChange: () => {},
				},
			},
		},
		onRemove: () => {},
	},
	{
		id: "contractors",
		terms: {
			from: {
				pick: {
					label: "GitHub team",
					options: TEAMS,
					value: "contractors",
					onChange: () => {},
				},
			},
			to: {
				pick: {
					label: "Role",
					options: ROLES,
					value: "viewer",
					onChange: () => {},
				},
			},
		},
		onRemove: () => {},
	},
];

const FIELDS = [
	{ value: "status", label: "Status" },
	{ value: "project", label: "Project" },
	{ value: "branch", label: "Branch" },
];

const ALERTS: Rule[] = [
	{
		id: "status",
		terms: {
			field: {
				label: "Field",
				options: FIELDS,
				value: "status",
				onChange: () => {},
			},
			operator: "is",
			value: {
				pick: {
					label: "Status",
					options: [
						{ value: "failed", label: "Failed" },
						{ value: "rolled-back", label: "Rolled back" },
					],
					value: "failed",
					onChange: () => {},
				},
			},
		},
		onRemove: () => {},
	},
	{
		id: "project",
		terms: {
			field: {
				label: "Field",
				options: FIELDS,
				value: "project",
				onChange: () => {},
			},
			operator: "is any of",
			value: {
				picks: {
					label: "Projects",
					options: [
						{ value: "api", label: "api" },
						{ value: "web", label: "web" },
						{ value: "billing", label: "billing" },
					],
					value: ["api", "billing"],
					onChange: () => {},
				},
			},
		},
		onRemove: () => {},
	},
	{
		id: "branch",
		terms: {
			field: {
				label: "Field",
				options: FIELDS,
				value: "branch",
				onChange: () => {},
			},
			operator: "is",
			value: {
				either: {
					label: "Branch",
					options: [
						{ value: "main", label: "main" },
						{ value: "release", label: "release" },
					],
					value: { typed: "hotfix/*" },
					onChange: () => {},
				},
			},
		},
		onRemove: () => {},
	},
];

function Mapped() {
	const [contractors, setContractors] = useState("admin");
	const [platform, setPlatform] = useState("admin");
	const rule = (
		id: string,
		team: string,
		role: string,
		onRole: (role: string) => void,
	): Rule => ({
		id,
		terms: {
			from: {
				pick: {
					label: "GitHub team",
					options: TEAMS,
					value: team,
					onChange: () => {},
				},
			},
			to: {
				pick: {
					label: "Role",
					options: ROLES,
					value: role,
					onChange: onRole,
				},
			},
		},
		onRemove: () => {},
		error:
			team === "contractors" && role === "admin"
				? "A contractors team can't map to Admin."
				: undefined,
	});
	return (
		<Rules
			rules={[
				rule("platform", "platform", platform, setPlatform),
				rule("contractors", "contractors", contractors, setContractors),
			]}
			add={{ label: "Map a team", onAct: () => {} }}
		/>
	);
}

function Routing() {
	const [severity, setSeverity] = useState(3);
	const [paged, setPaged] = useState(true);
	const [hours, setHours] = useState("business");
	const field = (value: string) => ({
		label: "Field",
		options: [
			{ value: "severity", label: "Severity" },
			{ value: "page", label: "Page" },
			{ value: "window", label: "Window" },
		],
		value,
		onChange: () => {},
	});
	return (
		<Rules
			rules={[
				{
					id: "severity",
					terms: {
						field: field("severity"),
						operator: "at least",
						value: {
							amount: {
								label: "Severity",
								value: severity,
								onChange: setSeverity,
								min: 1,
								max: 5,
							},
						},
					},
					onRemove: () => {},
				},
				{
					id: "page",
					terms: {
						field: field("page"),
						operator: "is",
						value: {
							on: { label: "Page on call", checked: paged, onChange: setPaged },
						},
					},
					onRemove: () => {},
				},
				{
					id: "window",
					terms: {
						field: field("window"),
						operator: "is",
						value: {
							choice: {
								label: "Window",
								options: [
									{ value: "business", label: "Business hours" },
									{ value: "always", label: "Always" },
								],
								value: hours,
								onChange: setHours,
							},
						},
					},
				},
			]}
			add={{ label: "Add a condition", onAct: () => {} }}
		/>
	);
}

async function rowsHold(
	{ canvas, loaded }: PlayContext,
	check: () => Promise<void>,
) {
	const host = hostOf(loaded);
	const wide = innerWidth;
	const across = wide >= 768 ? 320 : 1920;
	const order = () =>
		canvas
			.getAllByRole("group")
			.map((group) => group.getAttribute("aria-label"));
	const before = order();
	for (const width of [wide, across, wide, across, wide]) {
		await host.width(width);
		await expect(order()).toEqual(before);
		for (const group of canvas.getAllByRole("group")) {
			const remove = within(group).queryByRole("button", { name: /^Remove/ });
			if (remove) await expect(group.contains(remove)).toBe(true);
		}
		await check();
	}
}

export const examples = {
	teamRoles: {
		rest: () => (
			<Rules
				rules={TEAM_ROLES}
				add={{ label: "Map a team", onAct: () => {} }}
			/>
		),
	},
	deployAlerts: {
		rest: () => (
			<Rules
				rules={ALERTS}
				add={{ label: "Add a condition", onAct: () => {} }}
			/>
		),
	},
	teamRolesInvalid: {
		error: {
			render: () => <Mapped />,
			play: async (context) => {
				const host = hostOf(context.loaded);
				await rowsHold(context, async () => {
					const group = context.canvas.getByRole("group", {
						name: /^GitHub team, acme\/contractors/,
					});
					await expect(group).toHaveAccessibleDescription(
						"A contractors team can't map to Admin.",
					);
					await expect(
						within(group).getByRole("combobox", { name: /^Role/ }),
					).toHaveTextContent("Admin");
					await axNode(host, "group", /^GitHub team, acme\/contractors/);
				});
			},
		},
	},
	routing: {
		rest: {
			render: () => <Routing />,
			play: async (context) => {
				const host = hostOf(context.loaded);
				const { canvas, userEvent } = context;
				await userEvent.click(canvas.getByRole("radio", { name: "Always" }));
				await userEvent.click(
					canvas.getByRole("switch", { name: "Page on call" }),
				);
				const thumb = canvas.getByRole("slider", { name: "Severity" });
				thumb.focus();
				await host.key("ArrowRight");
				await rowsHold(context, async () => {
					await expect(
						canvas.getByRole("slider", { name: "Severity" }),
					).toHaveValue("4");
					await expect(
						canvas.getByRole("switch", { name: "Page on call" }),
					).not.toBeChecked();
					await expect(
						canvas.getByRole("radio", { name: "Always" }),
					).toBeChecked();
					await axNode(host, "radiogroup", "Window");
					await axNode(host, "slider", "Severity");
				});
			},
		},
	},
} satisfies Examples;
