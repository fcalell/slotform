import { Actions, Button } from "@slotform/react-ui/components/button";
import { Dialog } from "@slotform/react-ui/components/dialog";
import { Pane } from "@slotform/react-ui/components/pane";
import { Working } from "@slotform/react-ui/components/progress";
import { Panes, Shell } from "@slotform/react-ui/components/shell";
import { type ReactNode, useState } from "react";
import { wait } from "./sheet.tsx";

export default {
	title: "Components/Dialog",
	parameters: { layout: "fullscreen" },
};

function Over({ title }: { title: ReactNode }) {
	const [open, setOpen] = useState(true);
	const close = () => setOpen(false);
	return (
		<Shell
			brand={<span className="font-semibold text-lead">Showcase</span>}
			places={[{ key: "home", label: "Home", icon: "House", href: "/" }]}
			foot={[]}
			at="home"
		>
			<Panes
				front="left"
				left={
					<Pane title="Today">
						<Button narrow label="Quit" onAct={() => setOpen(true)} />
					</Pane>
				}
				right={<Pane name="Empty">{null}</Pane>}
			/>
			{open && (
				<Dialog
					label="Quit"
					title={title}
					onClose={close}
					foot={
						<Actions>
							<Button size="large" label="Cancel" onAct={close} />
							<Button size="large" primary label="Quit" onAct={wait} />
						</Actions>
					}
				>
					<p>
						They finish their step first, in ten minutes at most. The rest goes
						on when you open the app again.
					</p>
				</Dialog>
			)}
		</Shell>
	);
}

export const Usual = () => <Over title="Quit while 2 agents work here?" />;

export const WithIcon = () => (
	<Over
		title={
			<>
				<Working />2 agents finish their step
			</>
		}
	/>
);
