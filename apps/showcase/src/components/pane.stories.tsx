import {
	Actions,
	Button,
	ButtonIcon,
	ButtonText,
	StatusLine,
} from "@slotform/react-ui/components/button";
import { CheckboxRow } from "@slotform/react-ui/components/check";
import { Filters } from "@slotform/react-ui/components/filters";
import {
	CanvasPane,
	Confirm,
	Pane,
	PaneEnd,
	PaneMark,
	type PaneProps,
} from "@slotform/react-ui/components/pane";
import { Group, Row } from "@slotform/react-ui/components/row";
import { Search } from "@slotform/react-ui/components/search";
import { Segments } from "@slotform/react-ui/components/segments";
import { Panes, Shell } from "@slotform/react-ui/components/shell";
import { Tag } from "@slotform/react-ui/components/tag";
import { TextLink } from "@slotform/react-ui/components/text-link";
import { type ReactNode, useState } from "react";
import { refuse, Sheet } from "./sheet.tsx";

export default {
	title: "Components/Pane",
	parameters: { layout: "fullscreen" },
};

const nothing = () => {};

const LINES = Array.from({ length: 24 }, (_, index) => `Line ${index + 1}`);

const CONTENT = (
	<Group title="Details">
		{LINES.map((title) => (
			<Row key={title} icon="FileText" title={title} fact="1 page" />
		))}
	</Group>
);

function Frame({ left, right }: { left: ReactNode; right?: ReactNode }) {
	return (
		<Shell
			brand={<span className="font-semibold text-lead">Showcase</span>}
			places={[{ key: "home", label: "Home", icon: "House", href: "/" }]}
			foot={[]}
			at="home"
		>
			<Panes front="left" left={left} right={right} />
		</Shell>
	);
}

const MORE: PaneProps["more"] = [
	{
		key: "tv",
		icon: "Tv",
		label: "Show on the TV",
		line: "It opens on the TV in the living room.",
		onAct: nothing,
	},
];

function Renamed() {
	const [title, setTitle] = useState("Car insurance 2027");
	return (
		<Pane
			title={title}
			onRename={setTitle}
			subtitle="Two offers, one of them ends tonight"
			tag={<Tag name="Work" />}
			back={{ to: "Library", onBack: nothing }}
			first={<ButtonText label="Save" onAct={nothing} />}
			action={<ButtonIcon icon="Settings" label="Settings" onAct={nothing} />}
			more={MORE}
			foot={
				<Actions status="2 of 3 answered">
					<Button size="large" primary label="Next" onAct={nothing} />
				</Actions>
			}
		>
			{CONTENT}
		</Pane>
	);
}

function Listed() {
	const [text, setText] = useState("");
	const [view, setView] = useState<"list" | "days">("list");
	const [kind, setKind] = useState("Notes");
	return (
		<Pane
			place
			name="Library"
			views={
				<Segments
					label="View"
					options={[
						{ value: "list", label: "List" },
						{ value: "days", label: "Days" },
					]}
					value={view}
					onChange={setView}
				/>
			}
			search={
				<Search label="Search the Library" value={text} onChange={setText} />
			}
			filter={
				<Filters
					choices={[
						{
							label: "Kind",
							options: ["All kinds", "Notes", "Reports"],
							value: kind,
							onChange: setKind,
						},
					]}
					used={kind === "All kinds" ? 0 : 1}
					found="Show 24"
					onClear={() => setKind("All kinds")}
				/>
			}
			tools={
				kind !== "All kinds" && (
					<StatusLine text={kind}>
						<ButtonText label="Clear" onAct={() => setKind("All kinds")} />
					</StatusLine>
				)
			}
		>
			{CONTENT}
		</Pane>
	);
}

export const Usual = () => <Frame left={<Listed />} right={<Renamed />} />;

export const LinkInTheSubtitle = () => (
	<Frame
		left={
			<Pane
				title="The last crossing"
				subtitle={
					<>
						<TextLink label="Tidewater" href="/" />, season 2, episode 3, 52
						min.
					</>
				}
			>
				{CONTENT}
			</Pane>
		}
	/>
);

export const Opened = () => <Frame left={<Renamed />} right={<Listed />} />;

function Removable() {
	const [notes, setNotes] = useState(true);
	return (
		<Pane
			title="Webhooks that fail"
			subtitle="Delete it from the menu"
			back={{ onBack: nothing }}
			removal={{
				label: "Delete",
				line: "Remove it for everyone.",
				text: "The document is deleted. This cannot be undone.",
				ask: (
					<CheckboxRow
						title="Delete its notes too"
						on={notes}
						onChange={setNotes}
					/>
				),
				act: { label: "Delete", onAct: refuse },
			}}
			foot={
				<Actions>
					<Button size="large" label="Share" onAct={nothing} />
				</Actions>
			}
		>
			{CONTENT}
		</Pane>
	);
}

export const Removing = () => (
	<Frame
		left={<Removable />}
		right={
			<Pane
				title="It cannot be deleted"
				removal={{
					label: "Delete",
					line: "Remove it for everyone.",
					text: "The document is deleted.",
					blocked: "Only its owner can delete it.",
					act: { label: "Delete", onAct: nothing },
				}}
			>
				{CONTENT}
			</Pane>
		}
	/>
);

function Edited() {
	const [editing, setEditing] = useState(false);
	const stop = () => setEditing(false);
	return (
		<Pane
			title="House rules"
			subtitle="Changed yesterday"
			back={{ onBack: nothing, closes: true }}
			action={
				<ButtonText icon="Pencil" label="Edit" onAct={() => setEditing(true)} />
			}
			more={MORE}
			editing={
				editing
					? { onCancel: stop, act: { label: "Save", onAct: stop } }
					: undefined
			}
		>
			{CONTENT}
		</Pane>
	);
}

export const Edit = () => <Frame left={<Listed />} right={<Edited />} />;

export const BeingEdited = () => (
	<Frame
		left={<Listed />}
		right={
			<Pane
				title="House rules"
				back={{ onBack: nothing, closes: true }}
				editing={{
					onCancel: nothing,
					act: { label: "Save", onAct: nothing, blocked: "Nothing changed." },
				}}
			>
				{CONTENT}
			</Pane>
		}
	/>
);

export const TheQuestion = () => (
	<Sheet>
		<Confirm
			text="The document and its notes are deleted. This cannot be undone."
			act={{ label: "Delete", onAct: refuse }}
			onKeep={nothing}
		/>
	</Sheet>
);

export const MarkedAndLinked = () => (
	<PaneMark value={<Tag name="Harbour Studio" />}>
		<PaneEnd
			value={
				<Group title="Links">
					<Row
						icon="FileText"
						title="The boiler"
						line="It names this document"
						fact="Changed since"
						next
						onOpen={nothing}
					/>
				</Group>
			}
		>
			<Frame
				left={
					<Pane title="A title that is long enough to take more than one line of the page">
						<Group title="Details">
							<Row icon="FileText" title="Line 1" fact="1 page" />
						</Group>
					</Pane>
				}
				right={
					<Pane title="Short" back={{ onBack: nothing, closes: true }}>
						{null}
					</Pane>
				}
			/>
		</PaneEnd>
	</PaneMark>
);

export const OverACanvas = () => (
	<Frame
		left={
			<CanvasPane
				alone
				title="Garden app"
				subtitle="12 screens"
				back={{ onBack: nothing }}
				more={MORE}
				notice={
					<div className="rounded-xl bg-page px-4 shadow-(--overlay)">
						<StatusLine text="Two screens changed.">
							<ButtonText label="Show" onAct={nothing} />
						</StatusLine>
					</div>
				}
				first={
					<Button size="row" narrow primary label="Approve" onAct={nothing} />
				}
			>
				<div className="h-full bg-surface" />
			</CanvasPane>
		}
	/>
);
