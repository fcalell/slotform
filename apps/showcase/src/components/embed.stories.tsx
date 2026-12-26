import { Embed } from "@slotform/react-ui/components/embed";
import { useState } from "react";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Embed",
	parameters: { layout: "fullscreen" },
};

const PAGE =
	"<body style='margin:0;font:16px system-ui;padding:24px;background:#fdf9f2;color:#2b2622'><h1 style='margin:0 0 12px;font-size:24px'>Plan for the garden</h1><p>Sow the beans in the second week of May.</p></body>";

export const Usual = () => {
	const [open, setOpen] = useState(false);
	return (
		<Sheet>
			<Embed
				title="Plan for the garden"
				html={PAGE}
				onOpen={() => setOpen(!open)}
			/>
			{open && <Embed title="Plan for the garden, open" html={PAGE} />}
		</Sheet>
	);
};

export const FillsItsPlace = () => (
	<Sheet>
		<div className="h-160">
			<Embed title="Plan for the garden" html={PAGE} />
		</div>
	</Sheet>
);
