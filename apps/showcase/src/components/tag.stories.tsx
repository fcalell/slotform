import { Tag } from "@slotform/react-ui/components/tag";
import { Tip } from "@slotform/react-ui/components/tip";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Tag",
	parameters: { layout: "fullscreen" },
};

export const Usual = () => (
	<Sheet>
		<div className="flex gap-2 pt-10">
			<Tag name="Work" />
			<Tag name="Corner Shop" look="outlined" icon="Server" />
		</div>
	</Sheet>
);

export const Short = () => (
	<Sheet>
		<div className="flex gap-2 pt-10">
			<Tag name="Work" short="W" tip="Space: Work" />
			<Tag
				name="Corner Shop"
				look="outlined"
				icon="Server"
				short="C"
				tip="Server: Corner Shop"
			/>
			<Tip text="A tip">Put the pointer here</Tip>
		</div>
	</Sheet>
);
