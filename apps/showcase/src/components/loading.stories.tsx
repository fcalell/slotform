import {
	Loading,
	LoadingRows,
	LoadingTalk,
	LoadingText,
	RowFailed,
} from "@slotform/react-ui/components/loading";
import { Group } from "@slotform/react-ui/components/row";
import { refuse, Sheet, wait } from "./sheet.tsx";

export default {
	title: "Components/Loading",
	parameters: { layout: "fullscreen" },
};

export const Usual = () => (
	<Sheet>
		<Loading>
			<LoadingText />
			<LoadingRows rows={2} />
			<LoadingRows title="Steps" rows={6} />
		</Loading>
	</Sheet>
);

export const Conversation = () => (
	<Sheet>
		<LoadingTalk />
	</Sheet>
);

export const Failed = () => (
	<Sheet>
		<Group title="Needs you">
			<RowFailed title="What needs you did not load" onRetry={refuse} />
		</Group>
		<Group title="Loading again after a press">
			<RowFailed
				title="The events did not load"
				line="The rest of the page is as it was at 08:52."
				onRetry={wait}
			/>
		</Group>
	</Sheet>
);
