import { Group, Row } from "@slotform/react-ui/components/row";
import {
	Sound,
	TALK_WORDS,
	type TalkState,
} from "@slotform/react-ui/components/sound";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Sound",
	parameters: { layout: "fullscreen" },
};

const STATES = Object.keys(TALK_WORDS) as TalkState[];

export const All = () => (
	<Sheet>
		<Group title="How a talk goes">
			{STATES.map((state) => (
				<Row
					key={state}
					icon={<Sound state={state} />}
					title={TALK_WORDS[state]}
				/>
			))}
		</Group>
	</Sheet>
);
