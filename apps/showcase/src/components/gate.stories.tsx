import { Actions, Button } from "@slotform/react-ui/components/button";
import { Pane } from "@slotform/react-ui/components/pane";
import { Working } from "@slotform/react-ui/components/progress";
import { Group, Note, Row } from "@slotform/react-ui/components/row";
import { Gate, OwnWindow } from "@slotform/react-ui/components/shell";
import type { ReactNode } from "react";

export default {
	title: "Components/Gate",
	parameters: { layout: "fullscreen" },
};

const open = () => {};

const MARK = (
	<svg viewBox="0 0 24 24" fill="currentColor">
		<title>Showcase</title>
		<circle cx="12" cy="12" r="10" />
	</svg>
);

function Away({ children }: { children?: ReactNode }) {
	return (
		<Gate>
			<Pane
				brand={MARK}
				title="The server does not answer"
				subtitle="This page opens by itself when it is back."
				foot={
					<Actions>
						<Button size="large" label="Use another server" onAct={open} />
						<Button size="large" primary label="Try again" onAct={open} />
					</Actions>
				}
			>
				<Group title="Check">
					<Row
						icon="Network"
						title="Your private network"
						line="This device must be on it."
					/>
					<Row icon="Server" title="The server" line="It must be on." />
				</Group>
				{children}
			</Pane>
		</Gate>
	);
}

export const Usual = () => <Away />;

export const WithSteps = () => (
	<Gate steps={{ of: 3, at: 1 }}>
		<Pane
			title="Add an account"
			subtitle="You can add more later."
			foot={
				<Actions status="Nothing is added yet.">
					<Button size="large" label="Later" onAct={open} />
				</Actions>
			}
		>
			<Note icon={<Working />}>
				<p>Looking for accounts on this computer.</p>
			</Note>
		</Pane>
	</Gate>
);

export const InItsOwnWindow = () => (
	<OwnWindow value={true}>
		<Away />
	</OwnWindow>
);
