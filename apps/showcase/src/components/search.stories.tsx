import { Empty, Group, Row } from "@slotform/react-ui/components/row";
import { Search } from "@slotform/react-ui/components/search";
import { useState } from "react";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Search",
	parameters: { layout: "fullscreen" },
};

const NOTES = ["Car insurance 2027", "The boiler", "Shopping for May"];

export const Usual = () => {
	const [text, setText] = useState("");
	const [said, setSaid] = useState("insurance");
	const found = NOTES.filter((title) =>
		title.toLowerCase().includes(text.trim().toLowerCase()),
	);
	return (
		<Sheet>
			<Search label="Search notes" value={text} onChange={setText} />
			<Group title="Notes">
				{found.length === 0 && (
					<Empty>{`No results for “${text.trim()}”.`}</Empty>
				)}
				{found.map((title) => (
					<Row key={title} icon="FileText" title={title} find={text.trim()} />
				))}
			</Group>
			<Search label="With text in it" value={said} onChange={setSaid} />
		</Sheet>
	);
};
