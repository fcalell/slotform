import { CiteMark } from "@slotform/react-ui/components/cite";
import { Prose } from "@slotform/react-ui/components/prose";
import { Fold, Group } from "@slotform/react-ui/components/row";
import { useState } from "react";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Cite",
	parameters: { layout: "fullscreen" },
};

const SOURCES = [
	["Six cargo bikes measured", "tests.example", "The width of all six."],
	["Halden Short, sizes and prices", "halden.example", "What it costs."],
];

function Report() {
	const [at, setAt] = useState<number>();
	return (
		<>
			<Prose
				text={
					"Four of the six bikes are wider than the hallway [1]. The other two pass [1] [2].\n\n- The seat for a child costs €310 more [2]."
				}
				onCite={setAt}
			/>
			<Group title="Sources">
				{SOURCES.map(([title = "", host, supports], index) => (
					<Fold
						key={`${title}-${at === index + 1}`}
						opened={at === index + 1}
						icon={<CiteMark number={index + 1} />}
						title={title}
						line={host}
						fact=""
					>
						{supports}
					</Fold>
				))}
			</Group>
		</>
	);
}

export const Usual = () => (
	<Sheet>
		<Report />
	</Sheet>
);
