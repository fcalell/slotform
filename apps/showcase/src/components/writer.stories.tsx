import { Form, Setting } from "@slotform/react-ui/components/setting";
import {
	type Naming,
	type Piece,
	Writer,
} from "@slotform/react-ui/components/writer";
import { useState } from "react";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Writer",
	parameters: { layout: "fullscreen" },
};

const NAMES = [
	"Read the mail: Sender",
	"Read the mail: Date",
	"Check the price",
];

const piecesOf = (text: string): Piece[] => {
	const found = [
		...text.matchAll(
			/@(Read the mail: Sender|Read the mail: Date|Check the price|Old step)/g,
		),
	];
	const pieces: Piece[] = [];
	let end = 0;
	for (const { 0: said, 1: name = "", index } of found) {
		pieces.push({ at: end, text: text.slice(end, index) });
		const to = NAMES.includes(name) ? name : undefined;
		pieces.push({ at: index, text: said, to, lost: !to });
		end = index + said.length;
	}
	pieces.push({ at: end, text: text.slice(end) });
	return pieces.filter((piece) => piece.text !== "");
};

const naming = (names: readonly string[]): Naming => ({
	label: "Results of earlier steps",
	insert: "Insert a result",
	none: "No earlier step gives a result",
	groups:
		names.length === 0
			? []
			: [
					{
						title: "Earlier steps",
						options: names.map((name) => ({ id: name, title: name })),
					},
				],
	labelOf: (id) => id,
	piecesOf,
});

export const Usual = () => {
	const [text, setText] = useState(
		"Good morning,\n\nthe parcel arrives on Friday.",
	);
	const [asks, setAsks] = useState(
		"Write a short answer to @Read the mail: Sender and say no to @Old step.",
	);
	const [empty, setEmpty] = useState("");
	return (
		<Sheet>
			<Writer label="Text" value={text} onChange={setText} />
			<Writer
				label="Task"
				names={naming(NAMES)}
				value={asks}
				onChange={setAsks}
			/>
			<Form>
				<Setting label="Short">
					<Writer
						short
						placeholder="A website for the family’s recipes"
						value={empty}
						onChange={setEmpty}
					/>
				</Setting>
				<Setting label="Command" wrong="Write a command.">
					<Writer short mono value="pnpm check" onChange={() => {}} />
				</Setting>
				<Setting label="No names">
					<Writer short names={naming([])} value={empty} onChange={setEmpty} />
				</Setting>
			</Form>
		</Sheet>
	);
};
