import {
	Shell,
	type ShellGroup,
} from "@slotform/react-ui/components/old/shell";
import type { OptionPick, PlaceSpec } from "@slotform/ui-core/descriptors";
import { createFileRoute, Outlet, useLocation } from "@tanstack/react-router";
import { BOARD_TREE, type BoardNode } from "../../fixtures/tasks.ts";
import { act } from "../../lib/act.ts";
import { addToBoard, useWork } from "../../lib/tasks.ts";

export const Route = createFileRoute("/_app")({
	component: App,
});

const PLACES: PlaceSpec[] = [
	{ label: "Activity", icon: "Activity", count: 3, route: "#activity" },
	{
		label: "Projects",
		icon: "Folder",
		route: "/projects",
		children: [
			{ label: "Deploys", icon: "Rocket", route: "/deploys", count: 2 },
			{ label: "Usage", icon: "ChartColumn", route: "/usage" },
			{ label: "Domains", icon: "Globe", route: "/domains" },
			{
				label: "Logs from every environment of the storefront",
				icon: "Logs",
				route: "/logs",
				children: [
					{
						label: "Requests",
						icon: "Activity",
						route: "/requests",
						count: 12,
					},
				],
			},
		],
	},
	{ label: "Tasks", icon: "ListTodo", route: "/tasks" },
	{ label: "Keys", icon: "KeyRound", route: "/keys" },
	{ label: "Releases", icon: "Rocket", route: "/releases" },
	{ label: "Activity", icon: "ChartColumn", route: "/activity" },
	{ label: "Sprints", icon: "Archive", route: "/sprints" },
	{ label: "Flow", icon: "GitBranch", route: "/flow" },
	{ label: "Assistant", icon: "Sparkles", route: "/assistant" },
	{ label: "Members", icon: "Users", route: "/members" },
	{ label: "Settings", icon: "Settings", route: "/settings" },
	{ label: "Home", icon: "House", route: "/home" },
];

const SWITCHER: OptionPick = {
	label: "Workspaces",
	options: [
		{ value: "acme", label: "Acme", leading: { avatar: { name: "Acme" } } },
		{
			value: "globex",
			label: "Globex",
			leading: { avatar: { name: "Globex" } },
		},
		{
			value: "initech",
			label: "Initech",
			leading: { avatar: { name: "Initech" } },
		},
	],
	value: "acme",
	onChange: act,
	act: { label: "New workspace", icon: "Plus", onAct: act },
};

const ENVIRONMENTS = [
	{ value: "production", label: "Production", leading: { icon: "Globe" } },
	{ value: "staging", label: "Staging", leading: { icon: "FlaskConical" } },
] as const;

const environmentPlaces = (environment: string): PlaceSpec[] => [
	{
		label: "Deploys",
		icon: "Rocket",
		route: `/deploys?environment=${environment}`,
	},
	{ label: "Logs", icon: "Logs", route: `/logs?environment=${environment}` },
];

function App() {
	const work = useWork();
	const environment = useLocation({
		select: (at) => new URLSearchParams(at.searchStr).get("environment"),
	});
	const place = (node: BoardNode): PlaceSpec => {
		if (node.folder) {
			const children = node.folder.map(place);
			return {
				label: node.label,
				icon: "Folder",
				route: `#${node.id}`,
				children,
			};
		}
		return {
			label: node.label,
			icon: "ListChecks",
			route: `#${node.id}`,
			count: work.boards[node.id]?.length ?? 0,
			drop: {
				accepts: "task",
				label: `Add to ${node.label}`,
				onDrop: (drag) => addToBoard(node.id, drag.picked),
				done: `Added to ${node.label}`,
			},
		};
	};
	const groups: ShellGroup[] = [
		{
			label: "Environment",
			options: ENVIRONMENTS,
			value: environment ?? "production",
			places: environmentPlaces,
		},
		{ label: "Boards", places: BOARD_TREE.map(place) },
	];
	return (
		<Shell places={PLACES} groups={groups} switcher={SWITCHER}>
			<Outlet />
		</Shell>
	);
}
