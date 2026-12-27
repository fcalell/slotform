import { Actions, Button } from "@slotform/react-ui/components/button";
import { Pane } from "@slotform/react-ui/components/pane";
import { Group, Row } from "@slotform/react-ui/components/row";
import { Panes, Shell } from "@slotform/react-ui/components/shell";
import { dismiss, toast } from "@slotform/react-ui/lib/toast";
import { useEffect } from "react";
import { refuse } from "./sheet.tsx";

export default {
	title: "Components/Notices",
	parameters: { layout: "fullscreen" },
};

const nothing = () => {};

const LINES = Array.from({ length: 24 }, (_, index) => `Line ${index + 1}`);

const done = () =>
	toast("“Compare solar panels” stopped.", {
		act: { label: "Undo", onAct: () => toast("It runs again.") },
	});

const failed = () =>
	toast("The reply to Marta was not sent. Mail does not answer.", {
		id: "reply",
		tone: "failed",
		act: { label: "Try again", onAct: nothing },
	});

const news = () =>
	toast("Studio computer is connected again.", { tone: "idle" });

const long = () =>
	toast(
		"The copy of the photos stopped after two hours, because the storage at home did not answer. Nothing was lost, and it goes on from there.",
		{
			tone: "failed",
			subject: "Back up the photos of the last three years",
			act: { label: "Try again", onAct: nothing },
		},
	);

const STAYING = ["done", "news", "failed"];

function Frame({ first }: { first?: () => void }) {
	useEffect(() => {
		first?.();
		return () => STAYING.forEach(dismiss);
	}, [first]);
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
					<Pane
						place
						title="Notices"
						subtitle="Each button says something"
						more={[
							{ key: "read", icon: "Check", label: "Read", onAct: nothing },
						]}
						foot={
							<Actions>
								<Button size="large" label="Decline" onAct={refuse} />
								<Button size="large" primary label="Approve" onAct={done} />
							</Actions>
						}
					>
						<div className="grid grid-cols-2 gap-2">
							<Button label="Done" onAct={done} />
							<Button label="News" onAct={news} />
							<Button label="Failed" onAct={failed} />
							<Button label="Long" onAct={long} />
						</div>
						<Group title="Content">
							{LINES.map((title) => (
								<Row key={title} icon="FileText" title={title} />
							))}
						</Group>
					</Pane>
				}
				right={
					<Pane title="Beside it" action={null}>
						{null}
					</Pane>
				}
			/>
		</Shell>
	);
}

const sayFailed = () =>
	toast("The reply to Marta was not sent. Mail does not answer.", {
		id: "failed",
		tone: "failed",
		act: { label: "Try again", onAct: nothing },
	});

const sayDone = () =>
	toast("“Compare solar panels” stopped.", {
		id: "done",
		stays: true,
		act: { label: "Undo", onAct: nothing },
	});

const sayNeeds = () =>
	toast("Ask the school about lunch", {
		id: "needs",
		tone: "attention",
		stays: true,
		act: { label: "Open", onAct: nothing },
	});

const sayLong = () =>
	toast(
		"The copy of the photos stopped after two hours, because the storage at home did not answer. Nothing was lost, and it goes on from there.",
		{
			id: "failed",
			tone: "failed",
			subject: "Back up the photos of the last three years",
			act: { label: "Try again", onAct: nothing },
		},
	);

const sayMany = () => {
	sayDone();
	toast("Studio computer is connected again.", {
		id: "news",
		tone: "idle",
		stays: true,
	});
	sayFailed();
};

export const Usual = () => <Frame />;
export const Failed = () => <Frame first={sayFailed} />;
export const Done = () => <Frame first={sayDone} />;
export const NeedsYou = () => <Frame first={sayNeeds} />;
export const Long = () => <Frame first={sayLong} />;
export const Several = () => <Frame first={sayMany} />;
