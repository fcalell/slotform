import {
	Composer,
	ComposerButton,
	type ComposerProps,
	ComposerStrip,
} from "@slotform/react-ui/components/composer";
import type { FileItem } from "@slotform/react-ui/components/files";
import { Group } from "@slotform/react-ui/components/row";
import { RunningStrip } from "@slotform/react-ui/components/running";
import { useState } from "react";
import { refuse, Sheet, wait } from "./sheet.tsx";

export default {
	title: "Components/Composer",
	parameters: { layout: "fullscreen" },
};

const nothing = () => {};

const PICTURE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 3"><rect width="4" height="3" fill="#8fae7e"/></svg>')}`;

const DICTATES = { onListen: nothing, onKeep: nothing, onCancel: nothing };
const TALKS = { onStart: nothing, onMute: nothing, onEnd: nothing };
const VOICE = { dictation: DICTATES, talk: TALKS };

const FILES: FileItem[] = [
	{ id: "1", name: "quote-nordvik.pdf", fact: "1.2 MB" },
	{ id: "2", name: "floor-plan.pdf", fact: "3.4 MB", at: 0.35 },
	{ id: "3", name: "Hill.jpg", fact: "2 MB", src: PICTURE },
	{ id: "4", name: "Lake.jpg", fact: "2 MB", src: PICTURE },
];

function Written({
	start = "",
	files: first = [],
	...composer
}: Omit<Partial<ComposerProps>, "value" | "onChange" | "files"> & {
	start?: string;
	files?: readonly FileItem[];
}) {
	const [text, setText] = useState(start);
	const [files, setFiles] = useState(first);
	return (
		<Composer
			label="Ask"
			value={text}
			onChange={setText}
			files={files}
			onAttach={nothing}
			onDetach={(id) => setFiles(files.filter((file) => file.id !== id))}
			onSend={() => setText("")}
			{...composer}
		/>
	);
}

export const Usual = () => (
	<Sheet>
		<Group title="Empty, to write, dictate or talk">
			<Written {...VOICE} />
		</Group>
		<Group title="Dictation alone">
			<Written dictation={DICTATES} />
		</Group>
		<Group title="Text alone">
			<Written onAttach={undefined} />
		</Group>
		<Group title="With text">
			<Written start="Move the dentist to next week" {...VOICE} />
		</Group>
		<Group title="A long text">
			<Written
				start={Array.from({ length: 9 }, (_, at) => `Line ${at + 1}`).join(
					"\n",
				)}
			/>
		</Group>
		<Group title="Dictating">
			<Written dictation={{ ...DICTATES, heard: "Move the dentist" }} />
		</Group>
		<Group title="Before it is opened">
			<div className="grid gap-2">
				<ComposerButton label="Ask" voice onOpen={nothing} />
				<ComposerButton label="Ask about this" onOpen={nothing} />
			</div>
		</Group>
	</Sheet>
);

const STATES = [
	["starting", "The talk starts"],
	["listening", "It waits for words"],
	["hearing", "The person speaks"],
	["thinking", "The answer is being made"],
	["speaking", "The answer is spoken"],
	["working", "Something is worked on while it listens"],
	["muted", "The microphone is off"],
] as const;

export const Talking = () => (
	<Sheet>
		{STATES.map(([state, title]) => (
			<Group key={state} title={title}>
				<Written
					{...VOICE}
					talk={{ ...TALKS, state, muted: state === "muted" }}
				/>
			</Group>
		))}
		<Group title="Spoken while the microphone is off">
			<Written {...VOICE} talk={{ ...TALKS, state: "speaking", muted: true }} />
		</Group>
		<Group title="The talk is on another device">
			<Written
				dictation={DICTATES}
				strips={
					<RunningStrip
						running={{
							icon: "Speaker",
							name: "Kitchen",
							title: "Listening in the kitchen",
						}}
						state="Listening"
						end={{ label: "End", onAct: TALKS.onEnd }}
						here={{ label: "Talk here", onAct: TALKS.onStart }}
					/>
				}
			/>
		</Group>
		<Group title="Written during a talk">
			<Written
				{...VOICE}
				start="Only in June"
				talk={{ ...TALKS, state: "listening" }}
			/>
		</Group>
	</Sheet>
);

export const States = () => (
	<Sheet>
		<Group title="An answer is being made">
			<Written working onStop={wait} />
		</Group>
		<Group title="It cannot be stopped">
			<Written working />
		</Group>
		<Group title="Files, one still uploading">
			<Written start="Here they are" files={FILES} />
		</Group>
		<Group title="Lines over the text">
			<Written
				start="Ten days is fine"
				blocked="You are offline."
				strips={
					<>
						<ComposerStrip icon="CloudOff">
							You are offline. Reconnect to send.
						</ComposerStrip>
						<ComposerStrip act={{ label: "Undo", onAct: nothing }}>
							Moved to your archive.
						</ComposerStrip>
						<ComposerStrip onRemove={nothing}>
							About{" "}
							<span className="font-semibold text-ink">Car insurance</span>
						</ComposerStrip>
					</>
				}
			/>
		</Group>
		<Group title="Sending it fails">
			<Written start="Try this one" onSend={refuse} />
		</Group>
		<Group title="It is on its way">
			<Written start="Press Send" onSend={wait} />
		</Group>
	</Sheet>
);
