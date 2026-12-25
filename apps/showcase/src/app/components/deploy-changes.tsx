import { useQuery } from "@slotform/query/tanstack-query";
import { Code } from "@slotform/react-ui/components/old/code";
import { Diff } from "@slotform/react-ui/components/old/diff";
import { Prose } from "@slotform/react-ui/components/old/prose";
import { Section } from "@slotform/react-ui/components/old/section";
import { useRoute } from "@slotform/react-ui/lib/navigate";
import type { ChipMark, FileItem } from "@slotform/ui-core/descriptors";
import type { Selection } from "@slotform/ui-core/read";
import type { AppRouter } from "../../../.slotform/worker";
import { api } from "../lib/api.ts";

type Deploys = AppRouter["deploys"];
type OpenDeploy = Deploys["get"]["__output"];
type ChangedFile = Deploys["files"]["__output"][number];

const MARKS: Record<NonNullable<ChangedFile["mark"]>, ChipMark> = {
	added: { family: "green", label: "Added" },
	dependencies: { family: "amber", label: "Dependencies" },
	generated: { family: "neutral", label: "Generated" },
};

const toRow = (file: ChangedFile, seen: boolean, href: string): FileItem => ({
	key: file.path,
	path: file.path,
	added: lines(file.after, file.before),
	removed: lines(file.before, file.after),
	seen,
	chip: file.mark ? MARKS[file.mark] : undefined,
	href,
});

function lines(from: string, other: string): number {
	const kept = new Set(other.split("\n"));
	return from ? from.split("\n").filter((line) => !kept.has(line)).length : 0;
}

export const filesRead = (id: string) => api.deploys.files.query({ id });
export const logRead = (id: string) => api.deploys.log.query({ id });

function useChangedFiles(id: string, named: string | undefined) {
	const route = useRoute();
	const files = filesRead(id);
	const all: readonly ChangedFile[] = useQuery(files).data ?? [];
	const at = Math.max(
		0,
		all.findIndex((each) => each.path === named),
	);
	const open = all[at];
	const file = files.select((each) => each[at]);
	const diff = (
		<Diff
			label={open?.path ?? ""}
			before={file.select((each) => each?.before ?? "")}
			after={file.select((each) => each?.after ?? "")}
		/>
	);
	const rows = files.select((each) =>
		each.map((one, index) =>
			toRow(
				one,
				index <= at,
				index === at
					? route
					: `/deploys/${id}?file=${encodeURIComponent(one.path)}`,
			),
		),
	);
	return { rows, diff };
}

export function DeployChanges(props: {
	deploy: Selection<OpenDeploy>;
	deployId: string;
	file?: string;
}) {
	const { deploy, deployId } = props;
	const log = logRead(deployId);
	const files = useChangedFiles(deployId, props.file);
	return (
		<>
			<Section
				title="Description"
				read={deploy.select((each) => each.description)}
				empty={{ sentence: "This deploy did not edit its description." }}
			>
				<Diff
					label="Description"
					by="word"
					before={deploy.select((each) => each.description?.before ?? "")}
					after={deploy.select((each) => each.description?.after ?? "")}
				/>
			</Section>
			<Section title="Release notes">
				<Prose markdown={deploy.select((each) => each.notes)} />
			</Section>
			<Section
				title="Changes"
				items={files.rows}
				empty={{
					sentence: "This deploy rebuilt the commit already in production.",
				}}
			/>
			{files.diff}
			<Section title="Build log" read={log}>
				<Code text={log} tail={6} copy />
			</Section>
		</>
	);
}
