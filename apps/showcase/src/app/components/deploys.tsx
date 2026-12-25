import {
	useMutation,
	useQuery,
	useRefresh,
} from "@slotform/query/tanstack-query";
import { Banner } from "@slotform/react-ui/components/old/banner";
import { Button } from "@slotform/react-ui/components/old/button";
import { Code } from "@slotform/react-ui/components/old/code";
import type { RecordFact } from "@slotform/react-ui/components/old/pane";
import { Pane } from "@slotform/react-ui/components/old/pane";
import { type Row, Section } from "@slotform/react-ui/components/old/section";
import { Toolbar } from "@slotform/react-ui/components/old/toolbar";
import { age } from "@slotform/react-ui/lib/age";
import { navigate } from "@slotform/react-ui/lib/navigate";
import { toast } from "@slotform/react-ui/lib/toast";
import { reportSentence } from "@slotform/ui-core/action-bar";
import type {
	Act,
	ChipMark,
	IconAct,
	Keyed,
	Option,
} from "@slotform/ui-core/descriptors";
import { confirm } from "@slotform/ui-core/react/confirm";
import { useWords } from "@slotform/ui-core/react/words";
import type { Selection } from "@slotform/ui-core/read";
import type { Tone } from "@slotform/ui-core/tokens";
import { type ReactNode, useState } from "react";
import type { AppRouter } from "../../../.slotform/worker";
import { act } from "../lib/act.ts";
import { api } from "../lib/api.ts";
import { REGION_LABELS } from "../lib/regions.ts";
import { DeployChanges } from "./deploy-changes.tsx";

type Deploys = AppRouter["deploys"];
type Deploy = Deploys["list"]["__output"]["data"][number];
type OpenDeploy = Deploys["get"]["__output"];

const PAGE = 5;

export const deploysPage = () => api.deploys.list.query({ limit: PAGE });
export const deployRead = (id: string) => api.deploys.get.query({ id });

const ENVIRONMENTS: Record<Deploy["environment"], ChipMark> = {
	production: { family: "teal", label: "Production" },
	preview: { family: "violet", label: "Preview" },
};

const LABELS: Record<Tone, string> = {
	active: "Building",
	running: "Deploying",
	waiting: "Waiting",
	done: "Ready",
	attention: "Slow",
	failed: "Failed",
	idle: "Stopped",
};

const STATES: Option<Tone>[] = (
	["waiting", "active", "done", "failed"] as const
).map((state) => ({
	value: state,
	label: LABELS[state],
	leading: { tone: state },
}));

function moreOf(deploy: Deploy): Keyed<Act>[] {
	const redeploy = {
		key: "redeploy",
		label: "Redeploy",
		icon: "RotateCw",
		onAct: () => toast(`Redeploying ${deploy.commit}`),
	} as const;
	const copy = {
		key: "copy",
		label: "Copy URL",
		icon: "Copy",
		onAct: () => toast("URL copied"),
	} as const;
	return deploy.state === "waiting"
		? [
				{
					key: "retry",
					label: "Retry",
					icon: "RefreshCw",
					onAct: () => toast(`Retrying ${deploy.commit}`),
				},
				redeploy,
				copy,
			]
		: [redeploy, copy];
}

const toDeployRow = (deploy: Deploy): Row => ({
	key: deploy.id,
	leading: { avatar: { name: deploy.author } },
	title: deploy.message,
	trailing: { age: deploy.age },
	progress:
		deploy.progress === undefined
			? undefined
			: { value: deploy.progress * 100, max: 100 },
	line:
		deploy.state === "failed"
			? "Its pinned wrangler names a flag the lockfile no longer holds"
			: undefined,
	facts: [
		...(deploy.state === "failed"
			? [{ warning: "Install failed" }]
			: [{ tone: deploy.state, label: LABELS[deploy.state] }]),
		ENVIRONMENTS[deploy.environment],
		deploy.commit,
		deploy.branch,
	],
	more: moreOf(deploy),
	href: `/deploys/${deploy.id}`,
});

const matches = (deploy: Deploy, search: string) =>
	[deploy.message, deploy.branch, deploy.commit].some((field) =>
		field.toLowerCase().includes(search.trim().toLowerCase()),
	);

function DeployRows(props: {
	deploys: Selection<readonly Deploy[]>;
	search: string;
}) {
	const { search } = props;
	return (
		<Section
			items={props.deploys.select((rows) =>
				rows.filter((deploy) => matches(deploy, search)).map(toDeployRow),
			)}
		/>
	);
}

function Record(props: {
	deploy: Selection<OpenDeploy>;
	deployId: string;
	picked?: Tone;
	file?: string;
}) {
	const { deploy, picked } = props;
	const [cancelled, setCancelled] = useState(false);
	const [until] = useState(() => new Date(Date.now() + 90_000));
	const open = useQuery(deploy).data;
	const redeploying = open?.state === "active" && !cancelled;
	const stateOf = (each: OpenDeploy) => picked ?? each.state;
	const steps = deploy.select((each) => each.steps);
	return (
		<>
			{open?.state === "failed" ? (
				<Banner
					tone="failed"
					sentence="The build failed at Install: wrangler 4.12 needs Node 20."
					act={{ label: "Open logs", onAct: act }}
				/>
			) : null}
			{open && redeploying ? (
				<>
					<Banner sentence="The previous deploy serves traffic until this one is ready." />
					<Banner
						tone="running"
						sentence={`Deploying ${open.commit} from ${open.branch}`}
						until={until}
						act={{
							label: "Cancel",
							onAct: () => {
								setCancelled(true);
								toast("Deploy cancelled", { tone: "attention" });
							},
						}}
					/>
				</>
			) : null}
			<Section
				title="Summary"
				items={[
					{
						label: "Commit",
						title: deploy.select((each) => ({
							code: each.commit,
							copy: true as const,
						})),
					},
					{
						label: "Branch",
						title: deploy.select((each) => each.branch),
						href: `#${open?.branch ?? ""}`,
					},
					{
						label: "Region",
						title: deploy.select((each) => REGION_LABELS[each.region]),
						act: { icon: "Pencil", label: "Change region", onAct: act },
					},
					{
						label: "Status",
						title: deploy.select((each) => ({
							tone: stateOf(each),
							label: LABELS[stateOf(each)],
						})),
					},
					{ label: "Duration", title: "1 min 42 s" },
					{ label: "24h", title: "Build logs are kept" },
				]}
			/>
			<Section
				title="Domains"
				items={[
					{ label: "acme.dev", title: "Primary", href: "#acme.dev" },
					{ label: "www.acme.dev", title: "Redirect", href: "#www.acme.dev" },
				]}
			/>
			<Section
				title="Steps"
				items={steps.select((rows) =>
					rows.map((each) => ({
						key: each.id,
						title: each.name,
						facts: [{ tone: each.state, label: LABELS[each.state] }, each.took],
						href: `/deploys/${props.deployId}/steps/${each.id}`,
					})),
				)}
			/>
			<DeployChanges
				deploy={deploy}
				deployId={props.deployId}
				file={props.file}
			/>
		</>
	);
}

export function DeployStep(props: { deployId: string; stepId: string }) {
	const deploy = deployRead(props.deployId);
	const stepOf = (each: OpenDeploy) =>
		each.steps.find((one) => one.id === props.stepId);
	const step = deploy.select(stepOf);
	const open = useQuery(step).data;
	return (
		<>
			<Section
				key={props.stepId}
				title={step.select((one) => one?.name ?? props.stepId)}
				act={step.select(
					(one): IconAct => ({
						icon: "RotateCw",
						label: "Rerun",
						onAct: () => toast(`Rerunning ${one?.name}`),
					}),
				)}
				empty={{ sentence: "This step is not in the deploy." }}
				items={deploy.select((each) => {
					const one = stepOf(each);
					return one
						? [
								{
									label: "Status",
									title: { tone: one.state, label: LABELS[one.state] },
								},
								{ label: "Duration", title: one.took },
								{
									label: "Deploy",
									title: { code: each.commit, copy: true as const },
								},
							]
						: [];
				})}
			/>
			{open ? (
				<Section title="Log">
					<Code text={open.log} copy />
				</Section>
			) : null}
		</>
	);
}

function DeployDetails(props: { deploy: Selection<OpenDeploy> }) {
	const { deploy } = props;
	const remove = useMutation(api.deploys.remove.mutation());
	return (
		<>
			<Section
				title="About"
				items={[
					{ label: "Author", title: deploy.select((each) => each.author) },
					{ label: "Started", title: "10:42" },
					{
						label: "Deploy ID",
						title: deploy.select((each) => ({
							code: `dpl_${each.id}9q2m`,
							copy: true as const,
						})),
					},
				]}
			/>
			<Section
				title="Removal"
				description="Deleting this deploy takes its URL offline and removes its build output."
				act={deploy.select(
					(each): IconAct => ({
						icon: "Trash2",
						label: "Delete deploy",
						destructive: true,
						onAct: () =>
							confirm({
								title: `Delete ${each.commit}?`,
								sentence:
									"Its URL goes offline and its build output is removed. This cannot be undone.",
								act: {
									label: "Delete deploy",
									destructive: true,
									onAct: async () => {
										await remove({ id: each.id });
										navigate("/deploys");
									},
								},
								confirmName: {
									value: each.commit,
									label: `Type ${each.commit} to confirm`,
									blocked: "Type the commit to delete its deploy.",
								},
							}),
					}),
				)}
			/>
		</>
	);
}

export function DeployList() {
	const [search, setSearch] = useState("");
	const refresh = useRefresh();
	const deploys = deploysPage();
	const start = useMutation(api.deploys.start.mutation());
	const previews = useQuery(api.deploys.previews.query()).data;
	const removePreviews = useMutation(api.deploys.removePreviews.mutation());
	const words = useWords();
	const count = previews?.count ?? 0;
	return (
		<Pane
			read={deploys}
			empty={{ sentence: "No deploy has run on this project." }}
			acts={[
				{
					key: "deploy",
					primary: true,
					icon: "Plus",
					label: "Deploy",
					onAct: async () => {
						const started = await start({ branch: "main" });
						toast("Deploy started", {
							act: { label: "View", href: `/deploys/${started.id}` },
						});
					},
				},
				{
					key: "refresh",
					icon: "RefreshCw",
					label: "Refresh",
					onAct: () => refresh(deploys),
				},
			]}
			more={[
				{
					key: "hook",
					label: "Copy deploy hook",
					onAct: () => toast("Deploy hook copied"),
				},
				{ key: "export", label: "Export as CSV", onAct: act },
				{
					key: "previews",
					label: "Delete all previews",
					destructive: true,
					blocked:
						previews && count === 0 ? "No preview deploy is up." : undefined,
					subject: previews?.snapshot,
					confirm: {
						title:
							count === 1 ? "Delete 1 preview?" : `Delete ${count} previews?`,
						sentence: "Their URLs go offline. Production deploys stay.",
					},
					onAct: async () => {
						if (!previews) return;
						const report = await removePreviews({
							previews: {
								query: {},
								except: [],
								snapshot: previews.snapshot,
							},
						});
						toast(reportSentence(words, report) ?? "Previews deleted");
					},
				},
			]}
		>
			<Toolbar
				search={{
					value: search,
					onChange: setSearch,
					placeholder: "Message, branch or commit",
				}}
				chips={[
					{ family: "neutral", label: "Branch: main", onRemove: act },
					{ family: "neutral", label: "Author: Ana Ruiz", onRemove: act },
				]}
			>
				<Button
					act="secondary"
					icon="ListFilter"
					label="Filter"
					count={2}
					onAct={act}
				/>
				<Button act="secondary" icon="ArrowUpDown" label="Sort" onAct={act} />
				<Button glyph icon="SlidersHorizontal" label="Display" onAct={act} />
			</Toolbar>
			<DeployRows deploys={deploys} search={search} />
		</Pane>
	);
}

export function DeployRecord(props: {
	deployId: string;
	file?: string;
	children?: ReactNode;
}) {
	const deploy = deployRead(props.deployId);
	const [picked, setPicked] = useState<Tone>();
	return (
		<Pane
			read={deploy}
			title={deploy.select((each) => each.message)}
			record={{
				facts: [
					"acme-web",
					deploy.select((each) => ENVIRONMENTS[each.environment]?.label ?? ""),
					deploy.select((each) => age(each.age)),
					deploy.select(
						(each): RecordFact<Tone> => ({
							pick: {
								label: "Status",
								options: STATES,
								value: picked ?? each.state,
								onChange: setPicked,
							},
						}),
					),
					"$0.86",
				],
				image: {
					src: deploy.select((each) =>
						each.state === "failed" ? "" : "/mark.svg",
					),
					alt: "Preview of the deploy",
				},
			}}
		>
			<Record
				deploy={deploy}
				deployId={props.deployId}
				picked={picked}
				file={props.file}
			/>
			{props.children}
			<DeployDetails deploy={deploy} />
		</Pane>
	);
}
