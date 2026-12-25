import { Pane } from "@slotform/react-ui/components/old/pane";
import { type Row, Section } from "@slotform/react-ui/components/old/section";
import { Panes } from "@slotform/react-ui/components/old/shell";
import type { State } from "@slotform/ui-core/roster";
import { expect, screen, waitFor } from "storybook/test";
import type { Examples } from "../example.ts";
import { hostOf, tabTo } from "../host.ts";
import { never, readIn } from "../reads.ts";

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
				title={read.select((each) => each.message)}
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
					{ key: "copy", label: "Copy URL", onAct: () => {} },
					{
						key: "back",
						label: "Roll back",
						destructive: true,
						onAct: () => {},
					},
				]}
			>
				<Section
					title="Summary"
					items={[
						{
							label: "Commit",
							title: read.select((each) => each.commit),
						},
						{ label: "Branch", title: read.select((each) => each.branch) },
						{ label: "Region", title: read.select((each) => each.region) },
						{ label: "Duration", title: read.select((each) => each.took) },
					]}
				/>
			</Pane>
		</Panes>
	);
};

const folding = () => (
	<Panes title="Deploys">
		<Pane
			title="Fix the cart totals"
			record={{ facts: [{ tone: "done", label: "Ready" }, "Production"] }}
			acts={[
				{ key: "refresh", icon: "RefreshCw", label: "Refresh", onAct: never },
				{ key: "graph", icon: "Network", label: "Graph", onAct: () => {} },
				{
					key: "redeploy",
					primary: true,
					icon: "RotateCw",
					label: "Redeploy",
					onAct: () => {},
				},
			]}
			more={[{ key: "copy", label: "Copy URL", onAct: () => {} }]}
		>
			<Section items={PROJECTS} />
		</Pane>
	</Panes>
);

export const examples = {
	folding: {
		pending: {
			render: folding,
			play: async ({ canvas, loaded, userEvent }) => {
				const host = hostOf(loaded);
				await host.width(1920);
				const more = () => canvas.getByRole("button", { name: "More" });
				await tabTo(host, more());
				await host.key("Enter");
				await screen.findByRole("menuitem", { name: "Copy URL" });
				await host.key("ArrowDown");
				await host.key("Escape");
				await waitFor(() => expect(more()).toHaveFocus());
				await expect(screen.queryByRole("menu")).toBeNull();
				await userEvent.click(canvas.getByRole("button", { name: "Refresh" }));
				await waitFor(() =>
					expect(
						canvas.getByRole("button", { name: "Refresh" }),
					).toHaveAttribute("aria-busy", "true"),
				);
				for (const width of [320, 1920, 320, 1920]) {
					await host.width(width);
					if (width === 320) {
						await waitFor(() =>
							expect(
								canvas.queryByRole("button", { name: "Refresh" }),
							).toBeNull(),
						);
						await expect(more()).toHaveAttribute("aria-busy", "true");
						await tabTo(host, more());
						await host.key("Enter");
						await expect(screen.queryByRole("dialog")).toBeNull();
					} else {
						await waitFor(() =>
							expect(
								canvas.getByRole("button", { name: "Refresh" }),
							).toHaveAttribute("aria-busy", "true"),
						);
						await expect(more()).not.toHaveAttribute("aria-busy");
					}
					await expect(
						canvas.getAllByRole("button", { name: "Redeploy" }),
					).toHaveLength(1);
					await expect(
						canvas.getByRole("button", { name: "Redeploy" }),
					).toHaveAttribute("aria-disabled", "true");
				}
			},
		},
	},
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
								more: [
									{
										key: "unpair",
										label: "Unpair",
										destructive: true,
										onAct: () => {},
									},
								],
							},
						]}
					/>
				</Pane>
			</Panes>
		),
	},
} satisfies Examples;
