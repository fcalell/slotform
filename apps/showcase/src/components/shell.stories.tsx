import {
	Button,
	ButtonIcon,
	ButtonText,
} from "@slotform/react-ui/components/button";
import { Pane } from "@slotform/react-ui/components/pane";
import { Group, Row } from "@slotform/react-ui/components/row";
import type { Running } from "@slotform/react-ui/components/running";
import { Panes, Shell } from "@slotform/react-ui/components/shell";
import { Tag } from "@slotform/react-ui/components/tag";
import { toast } from "@slotform/react-ui/lib/toast";
import { type ReactNode, useEffect, useState } from "react";
import { refuse } from "./sheet.tsx";

export default {
	title: "Components/Shell",
	parameters: { layout: "fullscreen" },
};

const open = () => {};

const LINES = Array.from({ length: 24 }, (_, index) => `Line ${index + 1}`);

function Frame({
	at = "home",
	dock,
	running,
	children,
}: {
	at?: string;
	dock?: ReactNode;
	running?: Running;
	children?: ReactNode;
}) {
	const [front, setFront] = useState<"left" | "right">("left");
	return (
		<Shell
			brand={<span className="font-semibold text-lead">Showcase</span>}
			places={[
				{ key: "home", label: "Home", icon: "House", href: "/", waiting: 5 },
				{
					key: "chat",
					label: "Chat",
					icon: "MessageCircle",
					href: "/chat",
					running,
				},
			]}
			groups={[
				{
					title: "Library",
					icon: "LibraryBig",
					places: [
						{
							key: "documents",
							label: "Documents",
							icon: "FileText",
							href: "/documents",
						},
						{ key: "memory", label: "Memory", icon: "Brain", href: "/memory" },
					],
				},
				{
					title: "Studio",
					icon: "PencilRuler",
					places: [
						{
							key: "workflows",
							label: "Workflows",
							icon: "Workflow",
							href: "/workflows",
							waiting: 2,
						},
						{ key: "agents", label: "Agents", icon: "Bot", href: "/agents" },
					],
				},
				{
					title: "Domains",
					places: [
						{ key: "mail", label: "Mail", icon: "Mail", href: "/mail" },
						{ key: "code", label: "Code", icon: "CodeXml", href: "/code" },
					],
				},
				{
					title: "Views",
					places: [
						{
							key: "unread",
							label: "Unread from work",
							icon: "Mail",
							href: "/unread",
						},
					],
				},
			]}
			foot={[
				{
					key: "settings",
					label: "Settings",
					icon: "Settings",
					href: "/settings",
				},
			]}
			at={at}
			dock={dock}
		>
			<Panes
				front={front}
				left={
					<Pane
						place
						name="Home"
						title="Today"
						subtitle="Thursday 13 May"
						more={[
							{
								key: "tv",
								icon: "Tv",
								label: "Show on the TV",
								line: "It opens on the TV in the living room.",
								onAct: open,
							},
							{
								key: "clear",
								icon: "Eraser",
								label: "Clear",
								line: "Delete what is here.",
								blocked: "There is nothing to delete.",
								onAct: open,
							},
						]}
					>
						<Group title="Needs you">
							{LINES.map((title) => (
								<Row
									key={title}
									icon="FileText"
									title={title}
									fact="Today"
									onOpen={() => setFront("right")}
								/>
							))}
						</Group>
					</Pane>
				}
				right={
					<Pane
						back={{ onBack: () => setFront("left"), closes: true }}
						title="Car insurance 2027"
						subtitle="Two offers, one of them ends tonight"
						tag={<Tag name="Work" />}
						action={
							<ButtonText icon="MessageCircle" label="Ask" onAct={open} />
						}
						removal={{
							label: "Delete",
							line: "Remove it for everyone.",
							text: "The document and its notes are deleted. This cannot be undone.",
							act: { label: "Delete", onAct: open },
						}}
						foot={
							<div className="grid grid-cols-2 gap-2">
								<Button size="large" label="Decline" onAct={refuse} />
								<Button
									size="large"
									primary
									label="Approve"
									done="Approved. It is sent now."
									onAct={open}
								/>
							</div>
						}
					>
						<Group title="Details">
							{LINES.map((title) => (
								<Row key={title} icon="FileText" title={title} fact="1 page" />
							))}
						</Group>
					</Pane>
				}
			/>
			{children}
		</Shell>
	);
}

export const Usual = () => <Frame />;

export const InALevel = () => <Frame at="memory" />;

export const RunningElsewhere = () => (
	<Frame
		running={{
			icon: "Smartphone",
			name: "Phone",
			title: "Listening on Phone",
		}}
	/>
);

export const WithDock = () => (
	<Frame
		dock={
			<div className="flex h-14 items-center gap-1 rounded-xl bg-surface pr-1.5 pl-3 @min-[900px]/app:bg-page">
				<span className="min-w-0 flex-1 truncate font-medium text-ink text-small">
					Small Rooms
				</span>
				<ButtonIcon
					icon="Pause"
					solid
					label="Pause"
					place="line"
					onAct={open}
				/>
			</div>
		}
	/>
);

export const OnePane = () => (
	<Shell
		brand={<span className="font-semibold text-lead">Showcase</span>}
		places={[{ key: "home", label: "Home", icon: "House", href: "/" }]}
		foot={[]}
		at="home"
	>
		<Panes
			front="left"
			left={
				<Pane place wide name="Home">
					<Group title="Needs you">
						<Row icon="FileText" title="Line 1" fact="Today" />
					</Group>
				</Pane>
			}
		/>
	</Shell>
);

function Say() {
	useEffect(() => {
		toast("The note was saved.", { id: "saved", stays: true });
		toast("The server restarts tonight at 03:00.", {
			id: "news",
			tone: "idle",
			stays: true,
		});
		toast("The reply was not sent.", {
			id: "failed",
			tone: "failed",
			act: { label: "Try again", onAct: open },
		});
	}, []);
	return null;
}

export const WithNotices = () => (
	<Frame>
		<Say />
	</Frame>
);
