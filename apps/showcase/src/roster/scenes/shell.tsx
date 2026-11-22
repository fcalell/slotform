import { Banner } from "@slotform/react-ui/components/banner";
import { Dock } from "@slotform/react-ui/components/dock";
import { Pane } from "@slotform/react-ui/components/pane";
import { Shell } from "@slotform/react-ui/components/shell";
import { LockupProvider } from "@slotform/react-ui/lib/lockup";
import type {
	GroupSpec,
	OptionPick,
	PlaceSpec,
} from "@slotform/ui-core/descriptors";
import { SHELL_RAIL, SHELL_SIDEBAR } from "@slotform/ui-core/variants";
import type { ShowcaseScene } from "../class-sets.ts";
import { Judged } from "./judged.tsx";
import { StandInList } from "./layout-context.tsx";
import { MARK } from "./lockup.ts";
import { ACTIONS, Column, MORE } from "./place.tsx";
import { act } from "./section-rows.ts";
import { useLoadedTrack } from "./track.tsx";

// The first place, which the rail's first entry goes to.
const FIRST = "/activity";

// The selected place is the page the showcase stands on (`here`). It stands under
// Projects, a branch open on the path to it, three levels deep, its middle
// place's long label cut; the boards' folder is folded,
// as a branch the viewer has not opened is. Grouped, the Project and Boards
// places stand in their groups beside the ungrouped ones; ungrouped, in one
// sidebar.
function places(grouped: boolean, here: string): PlaceSpec[] {
	return [
		{ route: FIRST, label: "Activity", icon: "Activity", count: 44 },
		{
			route: "/projects",
			label: "Projects",
			icon: "Folder",
			children: [
				{
					route: "/environments",
					label: "Environments of the storefront, production first",
					icon: "Server",
					children: [
						{
							route: here,
							label: "Deploys",
							icon: "Rocket",
							count: 2,
						},
					],
				},
				{ route: "/domains", label: "Domains", icon: "Globe" },
			],
		},
		{
			route: "/usage",
			label: "Usage",
			icon: "ChartColumn",
			...(grouped && { group: "Project" }),
		},
		{
			route: "/logs/project",
			label: "Logs",
			icon: "Logs",
			...(grouped && { group: "Project" }),
		},
		{
			route: "#teams",
			label: "Teams",
			icon: "Folder",
			...(grouped && { group: "Boards" }),
			children: [
				{ route: "#web", label: "Web", icon: "ListChecks", count: 12 },
			],
		},
		{ route: "/logs", label: "Logs", icon: "Logs" },
		{ route: "/members", label: "Members", icon: "Users" },
		{ route: "/settings", label: "Settings", icon: "Settings", end: true },
	];
}

// A group that carries a switcher: the project's places follow its pick. Every
// group has its entry's icon.
const GROUPS: GroupSpec[] = [
	{
		label: "Project",
		icon: "Package",
		switcher: {
			label: "Projects",
			options: [
				{ value: "web", label: "Storefront", leading: { icon: "Folder" } },
				{ value: "app", label: "Checkout app", leading: { icon: "Folder" } },
			],
			value: "web",
			onChange: act,
			act: { label: "New project", icon: "Plus", onAct: act },
		},
	},
	{ label: "Boards", icon: "ListChecks" },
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

// The banner stands over the page's head.
const BANNER = (
	<Banner
		tone="failed"
		sentence="The last deploy of api failed."
		act={{ label: "Open logs", onAct: act }}
	/>
);

// The groups of an app whose groups are no scopes: no switcher leads the column.
const BARE_GROUPS: GroupSpec[] = GROUPS.map(({ label, icon }) => ({
	label,
	icon,
}));

// The sidebar's two sides start their entries level, whether a switcher region
// leads either (the region over one, its height as padding over the other) or
// none does (both at the top): the rail's first entry against the column's
// first place, both the first place's (`FIRST`): the rail's entry its link,
// the column's the place's row (`data-key`, its route).
const holding = (classes: string) =>
	classes
		.split(/\s+/)
		.map((token) => `[class~="${CSS.escape(token)}"]`)
		.join("");
function judgeLevel(host: HTMLElement) {
	const entry = host
		.querySelector(`${holding(SHELL_RAIL)} a[href="${FIRST}"]`)
		?.getBoundingClientRect();
	const place = host
		.querySelector(`${holding(SHELL_SIDEBAR)} [data-key="${FIRST}"]`)
		?.getBoundingClientRect();
	if (!entry || !place) return;
	if (Math.abs(entry.top - place.top) > 0.5)
		console.error(
			`the column's first place stands ${Math.round(place.top - entry.top)} px off the rail's first entry`,
		);
}

// A form of the Shell: `led` the app's mark and switcher over the rail (or the
// one sidebar), a banner and a dock, its Project group a scope; `bare` an app
// with places and groups alone, no lockup, no switcher, no group a scope.
type Form = "led" | "bare";

// The app has an icon: the Shell draws it in the switcher's row, the Gate as
// its lockup. The Shell draws the place around the route's Panes: a list Pane
// and the record it opened, a row with a hairline between them.
function Scene({ grouped, form }: { grouped: boolean; form: Form }) {
	useLoadedTrack({});
	const led = form === "led";
	return (
		<Column>
			<LockupProvider lockup={led ? MARK : null}>
				<Judged settle={2} judge={judgeLevel} className="contents">
					<Shell
						places={places(grouped, location.pathname)}
						groups={grouped ? (led ? GROUPS : BARE_GROUPS) : undefined}
						banner={led ? BANNER : undefined}
						switcher={led ? SWITCHER : undefined}
						foot={led ? <Dock /> : undefined}
					>
						<Pane
							acts={[
								{ icon: "Plus" as const, label: "Deploy", onAct: act },
								...ACTIONS,
							]}
							more={MORE}
						>
							<StandInList />
						</Pane>
						<Pane title="dpl_7Hp9aK" record={{}}>
							<StandInList />
						</Pane>
					</Shell>
				</Judged>
			</LockupProvider>
		</Column>
	);
}

// The Shell holding a Panes: on the resting row glyph with its groups (the
// rail and the group column), on the selected one with none (the one sidebar),
// on the selected row with its groups and nothing leading either side. The tab
// cells are the native shell's and draw no web scene. The other class sets are
// drawn inside those scenes.
export function drawShell(scene: ShowcaseScene) {
	const classSet = scene.classSet.name;
	if (classSet === "PLACE_ROW_GLYPH.state.rest")
		return <Scene grouped form="led" />;
	if (classSet === "PLACE_ROW_GLYPH.state.selected")
		return <Scene grouped={false} form="led" />;
	if (classSet === "PLACE_ROW.state.selected")
		return <Scene grouped form="bare" />;
	return undefined;
}
