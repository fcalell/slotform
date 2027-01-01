import { Accordion } from "@slotform/react-ui/components/accordion";
import {
	Actions,
	Button,
	ButtonText,
} from "@slotform/react-ui/components/button";
import { Diff } from "@slotform/react-ui/components/diff";
import {
	EditRow,
	TextRow,
	TextSetting,
} from "@slotform/react-ui/components/form";
import {
	Grid,
	type GridColumn,
	useGrid,
} from "@slotform/react-ui/components/grid";
import {
	Loading,
	LoadingRows,
	LoadingTalk,
	RowFailed,
} from "@slotform/react-ui/components/loading";
import { Pane } from "@slotform/react-ui/components/pane";
import { Preview } from "@slotform/react-ui/components/preview";
import { Prose } from "@slotform/react-ui/components/prose";
import { Empty, Group, Row } from "@slotform/react-ui/components/row";
import { Search } from "@slotform/react-ui/components/search";
import {
	Card,
	Form,
	Part,
	SwitchSetting,
} from "@slotform/react-ui/components/setting";
import { Panes } from "@slotform/react-ui/components/shell";
import { Table } from "@slotform/react-ui/components/table";
import { Reply, Said, Thread } from "@slotform/react-ui/components/thread";
import { type ComponentType, useState } from "react";

export default {
	title: "Components/Layout",
	parameters: { layout: "fullscreen" },
	decorators: [
		(Story: ComponentType) => (
			<div
				data-look=""
				className="@container/app h-dvh bg-page font-sans text-ink antialiased"
			>
				<Story />
			</div>
		),
	],
};

const COSTS = (
	<Table
		head={["Location", "Space", "Monthly cost"]}
		rows={[
			["Office", "240 GB", "€3.10"],
			["Home", "180 GB", "€2.40"],
		]}
	/>
);

export function Stacked() {
	const [name, rename] = useState("Studio");
	const [notify, setNotify] = useState(true);
	const wrong = name.trim() ? undefined : "Give the folder a name.";
	return (
		<Pane title="Backups">
			<Form>
				<Part title="Folders">
					<Card>
						<Form>
							<TextSetting
								label="Name"
								value={name}
								onChange={rename}
								wrong={wrong}
							/>
							<SwitchSetting
								label="Notify me"
								hint="Only if a copy fails."
								on={notify}
								onChange={setNotify}
							/>
						</Form>
					</Card>
				</Part>
				<Part title="Storage">
					<p>Two locations keep a copy of this folder.</p>
					<Card>Last copy today at 08:15</Card>
					<Accordion title="Schedule" opened>
						<p>Every morning, after the first change.</p>
					</Accordion>
					{COSTS}
				</Part>
				<Part title="Copies">
					<div className="grid grid-cols-2 gap-2">
						<Card>Office</Card>
						<Card>Home</Card>
					</div>
				</Part>
			</Form>
		</Pane>
	);
}

export function Editors() {
	const [folder, rename] = useState("Studio");
	const [server, setServer] = useState("Office");
	const [path, setPath] = useState("/photos");
	const [failed, setFailed] = useState(true);
	return (
		<Pane title="Folder details">
			<Group>
				<TextRow icon="Pencil" title="Name" value={folder} onSave={rename} />
				<EditRow icon="Server" title="Destination" fact={server} focus>
					{() => (
						<>
							<TextSetting label="Server" value={server} onChange={setServer} />
							<TextRow
								icon="Folder"
								title="Path"
								value={path}
								onSave={setPath}
								mono
							/>
						</>
					)}
				</EditRow>
				<Row icon="Clock" title="Last copy" fact="08:15" />
			</Group>
			<Group
				title="Locations"
				lead="The monthly cost depends on the space used."
			>
				{COSTS}
			</Group>
			<Group
				title="History"
				action={<ButtonText label="Refresh" onAct={() => setFailed(false)} />}
			>
				<div className="grid gap-2">
					<Accordion title="Today" fact="2 copies" opened>
						<Row icon="Check" title="Office" fact="08:15" />
						<Row icon="Check" title="Home" fact="08:10" />
					</Accordion>
					<Accordion title="Yesterday" fact={failed ? undefined : "1 copy"}>
						{failed ? (
							<RowFailed
								title="Could not load copies"
								onRetry={() => setFailed(false)}
							/>
						) : (
							<Row icon="Check" title="Home" fact="07:52" />
						)}
					</Accordion>
				</div>
			</Group>
			<Group title="Last copy">
				<div className="grid grid-cols-2 gap-2">
					<Card>08:15</Card>
					<Card>08:10</Card>
				</div>
			</Group>
		</Pane>
	);
}

const REPORT = `The office copy takes longer because it includes the archive.

| Location | Duration | Files checked | Last successful copy |
| --- | --- | --- | --- |
| Office | 12 min | 18,130 | Monday, 08:15 |
| Home | 8 min | 12,506 | Monday, 08:10 |

Both copies finished before the office opened.`;

export const Nested = () => (
	<Pane title="Archive">
		<Card>
			<Form>
				<strong>Daily copies</strong>
				<Accordion title="Report" opened>
					<Prose text={REPORT} />
				</Accordion>
			</Form>
		</Card>
		<Accordion title="Exceptions" opened>
			<Form>
				<Card>Skip files in the downloads folder.</Card>
				<Card>Keep original photos for a year.</Card>
			</Form>
		</Accordion>
		<Preview>
			<Group title="Locations">{COSTS}</Group>
			<Prose text={REPORT} />
		</Preview>
	</Pane>
);

export const Split = () => (
	<div className="flex h-full gap-2 bg-ground">
		<Panes front="left" left={<Stacked />} right={<Editors />} />
	</div>
);

const MESSAGES = [
	{ key: "question", body: <Said text="Did the copies finish on time?" /> },
	{
		key: "answer",
		body: (
			<Reply icon="Server">
				<Prose text={REPORT} />
			</Reply>
		),
	},
	{ key: "change", body: <Said text="What changed in the schedule?" /> },
	{
		key: "comparison",
		body: (
			<Reply icon="Code">
				<p>The first copy now starts an hour earlier.</p>
				<Diff
					hunks={[
						{
							lines: [
								{
									kind: "removed",
									before: 12,
									text: 'schedule("09:00", folders, { includeArchive: true });',
								},
								{
									kind: "added",
									after: 12,
									text: 'schedule("08:00", folders, { includeArchive: true });',
								},
							],
						},
					]}
				/>
				<p>The archive is still included.</p>
			</Reply>
		),
	},
];

function useLoading(initial: boolean) {
	const [waiting, setWaiting] = useState(initial);
	const action = (
		<ButtonText
			label="Loading"
			pressed={waiting}
			onAct={() => setWaiting(!waiting)}
		/>
	);
	return { waiting, action };
}

export function Conversation() {
	const { waiting, action } = useLoading(false);
	return (
		<Pane name="Conversation" action={action}>
			{waiting ? (
				<LoadingTalk />
			) : (
				<Thread items={MESSAGES} keyOf={({ key }) => key}>
					{({ body }) => body}
				</Thread>
			)}
		</Pane>
	);
}

const FOLDERS = [
	{ id: "Photos", size: 170 },
	{ id: "Documents", size: 54 },
	{ id: "Projects", size: 16 },
];

const COLUMNS: GridColumn<(typeof FOLDERS)[number]>[] = [
	{
		key: "folder",
		name: "Folder",
		value: ({ id }) => id,
		order: ({ id }) => id,
	},
	{
		key: "size",
		name: "Size",
		value: ({ size }) => `${size} GB`,
		order: ({ size }) => size,
		end: true,
	},
];

function useFolders() {
	const [search, setSearch] = useState("");
	const found = FOLDERS.filter(({ id }) =>
		id.toLowerCase().includes(search.toLowerCase()),
	);
	return {
		found,
		search: (
			<Search label="Find a folder" value={search} onChange={setSearch} />
		),
	};
}

export function Folders() {
	const { found, search } = useFolders();
	const [chosen, setChosen] = useState<string[]>([]);
	const [current, setCurrent] = useState<string>();
	const grid = useGrid("Backup folders", COLUMNS);
	return (
		<Pane
			title="Backup folders"
			search={search}
			foot={
				<Actions status={`${chosen.length} selected`}>
					<Button
						size="large"
						label="Clear selection"
						onAct={() => setChosen([])}
					/>
					<Button
						size="large"
						label="Select all matching folders"
						primary
						onAct={() => setChosen(found.map(({ id }) => id))}
					/>
				</Actions>
			}
		>
			{found.length === 0 ? (
				<Empty>No matching folders.</Empty>
			) : (
				<Grid
					grid={grid}
					items={found}
					size={FOLDERS.length}
					usual="Original order"
					current={current}
					chosen={chosen}
					onChosen={setChosen}
					onOpen={setCurrent}
					actsOf={({ id }) => [
						{
							key: "open",
							icon: "Folder",
							label: "Show folder",
							onAct: () => setCurrent(id),
						},
					]}
				/>
			)}
			{current && <Card>{current}</Card>}
		</Pane>
	);
}

export function LoadingSections() {
	const { found, search } = useFolders();
	const { waiting, action } = useLoading(true);
	return (
		<Pane name="Storage" action={action} search={search}>
			{waiting ? (
				<Loading>
					<LoadingRows rows={FOLDERS.length} />
					<LoadingRows title="Locations" rows={2} />
				</Loading>
			) : (
				<>
					<div className="empty:hidden">
						{found.length > 0 && (
							<Group>
								{found.map(({ id, size }) => (
									<Row key={id} icon="Folder" title={id} fact={`${size} GB`} />
								))}
							</Group>
						)}
					</div>
					{!found.length && <Empty>No matching folders.</Empty>}
					<Group title="Locations">
						<Row icon="Server" title="Office" />
						<Row icon="House" title="Home" />
					</Group>
				</>
			)}
		</Pane>
	);
}
