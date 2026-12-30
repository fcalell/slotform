import { ButtonText } from "@slotform/react-ui/components/button";
import {
	Composer,
	ComposerStrip,
	type Dictation,
	type Talk as Spoken,
} from "@slotform/react-ui/components/composer";
import type { FileItem } from "@slotform/react-ui/components/files";
import { DropHere } from "@slotform/react-ui/components/files";
import { Icon } from "@slotform/react-ui/components/icon";
import { LoadingTalk } from "@slotform/react-ui/components/loading";
import { Pane } from "@slotform/react-ui/components/pane";
import { Working } from "@slotform/react-ui/components/progress";
import { Prose } from "@slotform/react-ui/components/prose";
import { Fold, Lines, Note, Row } from "@slotform/react-ui/components/row";
import { Panes, Shell } from "@slotform/react-ui/components/shell";
import {
	Aloud,
	Answers,
	Day,
	type Reading,
	Reply,
	Said,
	Thread,
	useReading,
} from "@slotform/react-ui/components/thread";
import { type ReactNode, useState } from "react";

export default {
	title: "Components/Thread",
	parameters: { layout: "fullscreen" },
};

const nothing = () => {};

const PICTURE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 3"><rect width="4" height="3" fill="#8fae7e"/><circle cx="3" cy="1" r=".5" fill="#f7efcf"/></svg>')}`;

const LONG = `Copy the folder every night with \`rsync\`, and keep the last 30 days. **It takes about ten minutes to set up.**

## Set it up

1. Make a user for the backup, with write access to one folder only.
2. Add this computer’s key to that user.
   - Your key is in \`~/.ssh/id_ed25519.pub\`.
   - Never copy the file without “.pub”.
3. Save this script, then start it once by hand.

\`\`\`backup-photos.sh
#!/bin/sh
set -eu
rsync --archive --delete ~/Pictures/ backup@nas.local:/photos/
\`\`\`

## What it costs

| Keep | Space | Goes back |
| --- | --- | --- |
| Last copy only | 212 GB | One day |
| 30 days | 231 GB | One month |

> A backup that was never restored is a guess.

- [x] The storage has enough space
- [ ] Restore one album

The maker describes it in [its handbook](https://example.org).`;

const MARK = <Icon name="Sparkle" tone="ink" />;

const MESSAGES: { key: string; draw: ReactNode }[] = [
	{ key: "day", draw: <Day first text="Today, 09:05" /> },
	{
		key: "photos",
		draw: (
			<Said
				text="Here is the utility room. Which one should I get?"
				files={["One.jpg", "Two.jpg", "Three.jpg"].map((name) => ({
					id: name,
					name,
					src: PICTURE,
					onOpen: nothing,
				}))}
			/>
		),
	},
	{
		key: "read",
		draw: (
			<Fold icon="BookOpen" title="Read 14 sources" fact="4 min" weight="quiet">
				<Lines lines={["The maker’s handbook", "Two reviews"]} />
			</Fold>
		),
	},
	{
		key: "answer",
		draw: (
			<Reply icon={MARK}>
				<Prose text="Get the Nordvik 6. It fits the space, and it is the quietest of the three." />
				<Row
					icon="FileText"
					title="Heat pumps compared"
					fact="14 sources"
					weight="strong"
					next
					onOpen={nothing}
				/>
				<span className="justify-self-end">
					<ButtonText label="Undo" onAct={nothing} />
				</span>
			</Reply>
		),
	},
	{
		key: "file",
		draw: (
			<Said
				text="And this one?"
				about="Car insurance 2027"
				under="Said in the kitchen"
				files={[{ id: "a", name: "quote-nordvik.pdf", onOpen: nothing }]}
			/>
		),
	},
	{
		key: "long",
		draw: (
			<Reply icon="Code" by="Code">
				<Prose text={LONG} />
			</Reply>
		),
	},
	{
		key: "late",
		draw: (
			<Reply
				icon="House"
				by="House"
				answers={{ text: "Which rooms were too warm last night?", at: "09:05" }}
			>
				<Prose text="The bedroom, from 01:00 to 04:30. The other rooms stayed below 21°." />
			</Reply>
		),
	},
	{
		key: "stopped",
		draw: (
			<Note
				icon={<Icon name="TriangleAlert" tone="failed" />}
				title="Stopped before the end"
			>
				<p>The provider did not answer for two minutes.</p>
			</Note>
		),
	},
	{
		key: "failed",
		draw: <Said text="Try once more" state="failed" onAgain={nothing} />,
	},
	{
		key: "unknown",
		draw: <Said text="And the other" state="unknown" onAgain={nothing} />,
	},
	{
		key: "ask",
		draw: (
			<Reply icon={MARK}>
				<Prose text="Is the outside wall yours alone, or shared?" />
				<Answers
					answers={["Ours alone", "Shared", "Not sure"]}
					onAnswer={nothing}
				/>
			</Reply>
		),
	},
];

function Talk({
	items = MESSAGES,
	reading,
	files,
	strips,
	working,
	dictation,
	talk,
	body,
	start = "",
	over,
}: {
	items?: typeof MESSAGES;
	reading?: Reading;
	files?: readonly FileItem[];
	strips?: ReactNode;
	working?: boolean;
	dictation?: Dictation;
	talk?: Spoken;
	body?: ReactNode;
	start?: string;
	over?: ReactNode;
}) {
	const [text, setText] = useState(start);
	const { scroller, onScroll, over: latest } = useReading({ reading });
	return (
		<Shell
			brand={<span className="font-semibold text-lead">Showcase</span>}
			places={[{ key: "home", label: "Home", icon: "House", href: "/" }]}
			foot={[]}
			at="home"
		>
			<Panes
				front="left"
				right={<Pane name="Empty">{null}</Pane>}
				left={
					<div className="relative h-full">
						{over}
						<Pane
							name="Conversation"
							scroller={scroller}
							onScroll={onScroll}
							over={latest}
							foot={
								<Composer
									label="Ask"
									value={text}
									onChange={setText}
									files={files}
									strips={strips}
									working={working}
									dictation={dictation}
									talk={talk}
									onAttach={nothing}
									onDetach={nothing}
									onSend={() => setText("")}
									onStop={nothing}
								/>
							}
						>
							{body ?? (
								<Thread
									items={items}
									keyOf={({ key }) => key}
									end={
										working && (
											<Row
												icon={<Working />}
												title="Thinking"
												fact="Working"
												weight="quiet"
											/>
										)
									}
								>
									{({ draw }) => draw}
								</Thread>
							)}
						</Pane>
					</div>
				}
			/>
		</Shell>
	);
}

const DICTATES = { onListen: nothing, onKeep: nothing, onCancel: nothing };
const TALKS = { onStart: nothing, onMute: nothing, onEnd: nothing };
const VOICE = { dictation: DICTATES, talk: TALKS };

export const Usual = () => <Talk {...VOICE} />;

export const ReadEarlier = () => (
	<Talk reading={{ key: "file", offset: 0 }} {...VOICE} />
);

export const Answering = () => <Talk items={MESSAGES.slice(0, 2)} working />;

export const WithFiles = () => (
	<Talk
		items={MESSAGES.slice(0, 2)}
		files={[
			{ id: "1", name: "quote-nordvik.pdf", fact: "1.2 MB" },
			{ id: "2", name: "floor-plan.pdf", fact: "3.4 MB", at: 0.35 },
			{
				id: "3",
				name: "house-tour.mov",
				fact: "820 MB",
				wrong: "820 MB, the limit is 50 MB",
			},
			{
				id: "4",
				name: "meter.csv",
				fact: "64 KB",
				wrong: "Not uploaded",
				onRetry: nothing,
			},
			{ id: "5", name: "Hill.jpg", fact: "2 MB", src: PICTURE },
		]}
	/>
);

export const Dropping = () => (
	<Talk
		over={
			<DropHere
				title="Drop to add to your message"
				limit="Up to 10 files, 50 MB together"
			/>
		}
	/>
);

export const WithLines = () => (
	<Talk
		start="Ten days is fine"
		items={MESSAGES.slice(0, 2)}
		strips={
			<>
				<ComposerStrip icon="CloudOff">
					You are offline. Reconnect to send.
				</ComposerStrip>
				<ComposerStrip act={{ label: "Undo", onAct: nothing }}>
					Moved to your archive.
				</ComposerStrip>
				<ComposerStrip onRemove={nothing}>
					About <span className="font-semibold text-ink">Car insurance</span>
				</ComposerStrip>
			</>
		}
	/>
);

export const Listening = () => (
	<Talk
		items={MESSAGES.slice(0, 2)}
		dictation={{ ...DICTATES, heard: "Move the dentist to next week" }}
	/>
);

const ALOUD: typeof MESSAGES = [
	{
		key: "talk",
		draw: <Day first text="Today, 09:05, by voice on Phone" />,
	},
	{ key: "asked", draw: <Said text="Which of the three should I take?" /> },
	{
		key: "told",
		draw: (
			<Reply icon={MARK}>
				<Aloud
					beside
					text="Take the Nordvik 6. It costs a little more, and it is much quieter."
				/>
				<Prose text="The Nordvik 6 fits the cupboard and is the quietest of the three. The Halden S is €500 cheaper, but at 44 dB you would hear it in the bedroom." />
			</Reply>
		),
	},
	{ key: "next", draw: <Said text="What is on today?" /> },
	{
		key: "cut",
		draw: (
			<Reply icon={MARK}>
				<Aloud
					heard={39}
					text="Rain from two, the dentist at half past two, and dinner at Ana’s."
				/>
			</Reply>
		),
	},
	{ key: "live", draw: <Said live text="And tomorrow, is there" /> },
];

export const TalkingAloud = () => (
	<Talk items={ALOUD} talk={{ ...TALKS, state: "hearing" }} />
);

export const Loading = () => <Talk body={<LoadingTalk />} />;
