import { RowFailed } from "@slotform/react-ui/components/loading";
import { Group, Row } from "@slotform/react-ui/components/row";
import { Sandbox } from "@slotform/react-ui/components/sandbox";
import { useState } from "react";
import short from "../sealed/short.tsx?sealed";
import tall from "../sealed/tall.tsx?sealed";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Sandbox",
	parameters: { layout: "fullscreen" },
};

function Page({ title, src }: { title: string; src: string }) {
	const [ended, setEnded] = useState(false);
	return (
		<Sheet>
			{ended ? (
				<RowFailed title={title} onRetry={() => setEnded(false)} />
			) : (
				<Sandbox
					title={title}
					src={src}
					onOpen={() => () => {}}
					onEnd={() => setEnded(true)}
				/>
			)}
			<Group title="Around it">
				<Row icon="House" title="A row of the app" fact="Today" />
			</Group>
		</Sheet>
	);
}

export const Short = () => (
	<Page title="The light in the living room" src={short} />
);

export const Tall = () => <Page title="All lights" src={tall} />;

export const Slow = () => (
	<Page title="A page that never comes" src="data:text/html," />
);
