import {
	DropHere,
	FileButton,
	type FileItem,
	FileLine,
	Picture,
	Pictures,
	pickedFile,
	type SentFile,
	sizeInWords,
} from "@slotform/react-ui/components/files";
import { Group } from "@slotform/react-ui/components/row";
import { type ChangeEvent, useState } from "react";
import { refuse, Sheet } from "./sheet.tsx";

export default {
	title: "Components/Files",
	parameters: { layout: "fullscreen" },
};

const nothing = () => {};

const drawn = (color: string) =>
	`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 3"><rect width="4" height="3" fill="${color}"/><circle cx="3" cy="1" r=".5" fill="#f7efcf"/></svg>`)}`;

const PICTURES: SentFile[] = ["#8fae7e", "#7fa3b5", "#c2714f", "#7c6a58"].map(
	(color, index) => ({
		id: color,
		name: `Picture ${index + 1}`,
		src: drawn(color),
		onOpen: nothing,
	}),
);

const FILES: FileItem[] = [
	{ id: "1", name: "contract-2027.pdf", fact: sizeInWords(1_240_000) },
	{ id: "2", name: "Hill.jpg", fact: "2 MB", src: drawn("#8fae7e") },
	{ id: "3", name: "floor-plan.pdf", fact: "3.4 MB", at: 0.62 },
	{
		id: "4",
		name: "house-tour-of-the-whole-second-floor.mov",
		fact: "820 MB",
		wrong: "820 MB, the limit is 50 MB",
	},
	{
		id: "5",
		name: "meter.csv",
		fact: sizeInWords(64_000),
		wrong: "Not uploaded",
		onRetry: refuse,
	},
];

export const Usual = () => {
	const [files, setFiles] = useState(FILES);
	return (
		<Sheet>
			<Group title="That go with a message">
				<div className="rounded-xl bg-surface">
					{files.map((file) => (
						<FileLine
							key={file.id}
							file={file}
							onRemove={() => setFiles(files.filter((one) => one !== file))}
						/>
					))}
				</div>
			</Group>
			<Group title="That stay">
				<div className="rounded-xl bg-surface">
					<FileLine
						file={{ id: "1", name: "contract-2027.pdf", fact: "1.2 MB" }}
					/>
				</div>
			</Group>
			<Group title="That came with a message">
				<div className="grid gap-1.5">
					<FileButton
						file={{ id: "a", name: "quote-nordvik.pdf", onOpen: nothing }}
					/>
					<FileButton file={{ id: "b", name: "notes.txt", href: "/home" }} />
					<FileButton file={{ id: "c", name: "It cannot be opened.zip" }} />
				</div>
			</Group>
		</Sheet>
	);
};

export const Photos = () => (
	<Sheet>
		{[1, 2, 3, 4].map((count) => (
			<Group key={count} title={count === 1 ? "One" : `${count} pictures`}>
				<div className="w-fit">
					<Pictures files={PICTURES.slice(0, count)} />
				</div>
			</Group>
		))}
		<Group title="It is not here yet">
			<Pictures files={[{ id: "none", name: "Shelves.jpg" }]} />
		</Group>
		<Group title="As wide as the page">
			<Picture name="A hill" src={drawn("#8fae7e")} aspect={4 / 3} />
		</Group>
	</Sheet>
);

export const Dropping = () => (
	<Sheet>
		<div className="relative h-80 rounded-2xl bg-surface p-5">
			What stands under it
			<DropHere
				title="Drop to add to your message"
				limit="Up to 10 files, 50 MB together"
			/>
		</div>
	</Sheet>
);

export const Picking = () => {
	const [names, setNames] = useState<string[]>([]);
	const take = ({ target }: ChangeEvent<HTMLInputElement>) =>
		setNames(Array.from(target.files ?? [], (file) => pickedFile(file).name));
	return (
		<Sheet>
			<input type="file" multiple aria-label="Files" onChange={take} />
			<p className="text-body">{names.join(", ") || "Nothing chosen"}</p>
		</Sheet>
	);
};
