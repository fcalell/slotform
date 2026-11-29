import { Rules } from "@slotform/react-ui/components/rules";
import type { Rule } from "@slotform/ui-core/descriptors";
import type { Examples } from "../example.ts";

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
} satisfies Examples;
