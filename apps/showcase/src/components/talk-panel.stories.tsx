import { Canvas } from "@slotform/react-ui/components/canvas";
import { Composer } from "@slotform/react-ui/components/composer";
import { Icon } from "@slotform/react-ui/components/icon";
import { CanvasPane, Pane, PaneAsk } from "@slotform/react-ui/components/pane";
import { Group, Row } from "@slotform/react-ui/components/row";
import { TalkPanel } from "@slotform/react-ui/components/talk-panel";
import { Reply, Said } from "@slotform/react-ui/components/thread";
import { type ReactNode, useState } from "react";

export default {
	title: "Components/Talk panel",
	parameters: { layout: "fullscreen" },
};

const nothing = () => {};
const SPARK = <Icon name="Sparkle" tone="ink" />;
const LINES = Array.from({ length: 24 }, (_, index) => `Line ${index + 1}`);

function Asking({
	start = true,
	said = [],
	children,
}: {
	start?: boolean;
	said?: readonly string[];
	children: ReactNode;
}) {
	const [open, setOpen] = useState(start);
	const [whole, setWhole] = useState(false);
	const [text, setText] = useState("");
	const [messages, setMessages] = useState(said);
	return (
		<div
			data-look=""
			className="@container/app h-dvh bg-page font-sans text-ink antialiased"
		>
			<PaneAsk
				value={{
					label: "Ask",
					open,
					whole,
					onOpen: () => setOpen(true),
					onClose: () => setOpen(false),
					panel: (
						<TalkPanel
							icon={SPARK}
							who="Code"
							role="Webhooks that fail"
							count={messages.length}
							whole={whole}
							onWhole={setWhole}
							onClose={() => setOpen(false)}
							composer={
								<Composer
									label="Ask or request a change"
									value={text}
									onChange={setText}
									onSend={() => {
										setMessages([...messages, text]);
										setText("");
									}}
								/>
							}
						>
							{messages.length > 0 &&
								messages.map((message) => (
									<div key={message} className="grid gap-4">
										<Said text={message} />
										<Reply icon={SPARK}>It is sent again for one day.</Reply>
									</div>
								))}
						</TalkPanel>
					),
				}}
			>
				{children}
			</PaneAsk>
		</div>
	);
}

const PAGE = (
	<Pane
		title="Webhooks that fail"
		subtitle="Five files"
		back={{ onBack: nothing }}
	>
		<Group title="Files">
			{LINES.map((title) => (
				<Row key={title} icon="FileText" title={title} />
			))}
		</Group>
	</Pane>
);

export const Closed = () => <Asking start={false}>{PAGE}</Asking>;
export const NothingAsked = () => <Asking>{PAGE}</Asking>;
export const Answered = () => (
	<Asking said={["What happens to one that fails?", "And after a day?"]}>
		{PAGE}
	</Asking>
);
export const OverACanvas = () => (
	<Asking said={["What happens to one that fails?"]}>
		<CanvasPane alone name="Cards" title="Cards" back={{ onBack: nothing }}>
			<Canvas label="Cards" board={{ width: 800, height: 400 }} start={1}>
				{() => (
					<div className="absolute top-20 left-20 rounded-2xl bg-surface p-5">
						One card
					</div>
				)}
			</Canvas>
		</CanvasPane>
	</Asking>
);
