import { Pane } from "@slotform/react-ui/components/pane";
import { type Row, Section } from "@slotform/react-ui/components/section";
import { Panes } from "@slotform/react-ui/components/shell";
import type { State } from "@slotform/ui-core/roster";
import type { Examples } from "../example.ts";
import { readIn } from "../reads.ts";

interface Deploy {
	message: string;
	commit: string;
	branch: string;
	region: string;
	took: string;
}

const DEPLOY: Deploy = {
	message: "Fix the cart totals when a coupon expires mid-checkout",
	commit: "9f3c2ab",
	branch: "fix/cart-totals",
	region: "Frankfurt, eu-central-1",
	took: "1 min 42 s",
};

const NO_DEPLOY: Deploy = {
	message: "",
	commit: "",
	branch: "",
	region: "",
	took: "",
};

const PROJECTS: Row[] = [
	{
		key: "storefront",
		leading: { icon: "Folder" },
		title: "storefront",
		facts: [{ tone: "done", label: "Ready" }, "fra"],
		href: "#storefront",
	},
	{
		key: "api",
		leading: { icon: "Folder" },
		title: "api",
		facts: [{ tone: "running", label: "Building" }, "iad"],
		href: "#api",
	},
	{
		key: "jobs",
		leading: { icon: "Folder" },
		title: "nightly-jobs",
		facts: [{ warning: "Install failed" }, "sin"],
		href: "#jobs",
	},
];

const projects = (state: State) => {
	const read = readIn("pane/projects", state, PROJECTS, []);
	return (
		<Panes title="Projects">
			<Pane
				acts={[
					{
						key: "new",
						primary: true,
						icon: "Plus",
						label: "New project",
						onAct: () => {},
					},
				]}
				read={read}
				empty={{
					sentence: "No project yet. Create one to deploy your first commit.",
					act: { label: "New project", onAct: () => {} },
				}}
			>
				<Section items={read} />
			</Pane>
		</Panes>
	);
};

const deploy = (state: State) => {
	const read = readIn("pane/deploy", state, DEPLOY, NO_DEPLOY);
	return (
		<Panes title="Deploys">
			<Pane
				read={read}
				noun="deploy"
				title={read.at((each) => each.message)}
				record={{
					facts: [{ tone: "done", label: "Ready" }, "Production", "$0.86"],
				}}
				acts={[
					{
						key: "redeploy",
						primary: true,
						icon: "RotateCw",
						label: "Redeploy",
						onAct: () => {},
					},
				]}
				more={[
					{ label: "Copy URL", onAct: () => {} },
					{ label: "Roll back", destructive: true, onAct: () => {} },
				]}
			>
				<Section
					title="Summary"
					items={[
						{
							label: "Commit",
							title: read.at((each) => each.commit),
						},
						{ label: "Branch", title: read.at((each) => each.branch) },
						{ label: "Region", title: read.at((each) => each.region) },
						{ label: "Duration", title: read.at((each) => each.took) },
					]}
				/>
			</Pane>
		</Panes>
	);
};

export const examples = {
	projects: {
		rest: () => projects("rest"),
		loading: () => projects("loading"),
		empty: () => projects("empty"),
		error: () => projects("error"),
	},
	deploy: {
		rest: () => deploy("rest"),
		loading: () => deploy("loading"),
		error: () => deploy("error"),
		busy: () => deploy("busy"),
		stale: () => deploy("stale"),
		paused: () => deploy("paused"),
	},
	settings: {
		rest: () => (
			<Panes title="Settings">
				<Pane
					acts={[
						{
							key: "refresh",
							icon: "RefreshCw",
							label: "Refresh",
							onAct: () => {},
						},
					]}
				>
					<Section
						title="Status page"
						description="Where your customers read whether Acme is up."
						items={[
							{
								key: "domain",
								leading: { icon: "Globe" },
								title: "status.acme.app",
								facts: ["Verified"],
							},
						]}
					/>
					<Section
						title="Paired devices"
						items={[
							{
								key: "studio",
								leading: { icon: "Monitor" },
								title: "Studio display",
								facts: ["Paired Sep 12"],
								more: [{ label: "Unpair", destructive: true, onAct: () => {} }],
							},
						]}
					/>
				</Pane>
			</Panes>
		),
	},
} satisfies Examples;
