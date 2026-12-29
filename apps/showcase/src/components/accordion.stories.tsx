import { Accordion } from "@slotform/react-ui/components/accordion";
import { Icon } from "@slotform/react-ui/components/icon";
import {
	Loading,
	LoadingRows,
	RowFailed,
} from "@slotform/react-ui/components/loading";
import { Group, Row } from "@slotform/react-ui/components/row";
import { type ReactNode, useState } from "react";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Accordion",
	parameters: { layout: "fullscreen" },
};

const nothing = () => {};

const Seasons = ({ children }: { children: ReactNode }) => (
	<Sheet>
		<Group title="Seasons">
			<div className="grid gap-2 pt-1.5">{children}</div>
		</Group>
	</Sheet>
);

const EPISODES = (
	<>
		<Row icon="Tv" title="The last crossing" fact="52 min" onOpen={nothing} />
		<Row icon="Tv" title="Low water" fact="31 min left" onOpen={nothing} />
		<Row
			icon={<Icon name="Check" tone="done" line="strong" />}
			title="Ledger"
			fact="54 min"
			weight="quiet"
			onOpen={nothing}
		/>
	</>
);

export const Usual = () => (
	<Seasons>
		<Accordion title="Season 2" fact="1 of 3 watched" opened>
			{EPISODES}
		</Accordion>
		<Accordion title="Season 1" fact="Watched" quiet>
			{EPISODES}
		</Accordion>
	</Seasons>
);

export const Closed = () => (
	<Seasons>
		<Accordion title="Season 3" fact="3 episodes">
			{EPISODES}
		</Accordion>
		<Accordion title="Season 2">{EPISODES}</Accordion>
		<Accordion title="Season 1" fact="Watched" quiet>
			{EPISODES}
		</Accordion>
		<Accordion
			title="The winter in which the harbour stayed open, told again from the other side of the water"
			fact="3 of 8 watched"
		>
			{EPISODES}
		</Accordion>
	</Seasons>
);

function Late() {
	const [loaded, setLoaded] = useState(false);
	return (
		<Accordion
			title="Season 1"
			fact={loaded && "1 of 3 watched"}
			onOpen={() => setTimeout(() => setLoaded(true), 1500)}
		>
			{loaded ? (
				EPISODES
			) : (
				<Loading>
					<LoadingRows rows={3} />
				</Loading>
			)}
		</Accordion>
	);
}

export const LoadsWhenOpened = () => (
	<Seasons>
		<Late />
	</Seasons>
);

export const Failed = () => (
	<Seasons>
		<Accordion title="Season 1" opened>
			<RowFailed title="The episodes did not load" onRetry={nothing} />
		</Accordion>
	</Seasons>
);
