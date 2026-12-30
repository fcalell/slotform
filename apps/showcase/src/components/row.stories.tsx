import {
	ActionsInline,
	Button,
	ButtonIcon,
	ButtonText,
} from "@slotform/react-ui/components/button";
import { Icon } from "@slotform/react-ui/components/icon";
import { LoadingRows, RowFailed } from "@slotform/react-ui/components/loading";
import { Progress, Working } from "@slotform/react-ui/components/progress";
import {
	Choice,
	ControlRow,
	Empty,
	Fold,
	Group,
	Lines,
	Note,
	RadioGroup,
	Row,
	Under,
} from "@slotform/react-ui/components/row";
import { Stone } from "@slotform/react-ui/components/stone";
import { Tag } from "@slotform/react-ui/components/tag";
import { useState } from "react";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Row",
	parameters: { layout: "fullscreen" },
};

const open = () => {};

export const Usual = () => (
	<Sheet>
		<Group title="Needs you">
			<Row
				icon={<Stone />}
				title="Approve the reply to Marta"
				tag={<Tag name="Work" />}
				fact="Until 11:00"
				tell="pressing"
				weight="strong"
				onOpen={open}
			/>
			<Row
				icon={<Stone hollow />}
				title="Buy the train tickets"
				fact="Sending"
				weight="strong"
				onOpen={open}
			/>
		</Group>
		<Group title="In the background" note="3 running">
			<Row
				icon={<Progress value={0.6} />}
				title="Compare heat pumps"
				fact="4 of 6 steps"
				weight="quiet"
				onOpen={open}
			/>
			<Row
				icon={<Working />}
				title="Back up the photos of the last three years to the storage at home"
				line="Started by the schedule, every night at 02:00"
				fact="12 min"
				weight="quiet"
				onOpen={open}
			/>
			<Row
				icon={<Icon name="Check" tone="done" line="strong" />}
				title="3 finished overnight"
				weight="quiet"
				next
				onOpen={open}
			/>
		</Group>
		<Group title="States of the fact">
			<Row
				icon="FileText"
				title="Everything passed"
				fact="Passed"
				tell="good"
				onOpen={open}
			/>
			<Row
				icon="FileText"
				title="One check failed"
				fact="1 failed"
				tell="bad"
				onOpen={open}
			/>
			<Row
				icon="FileText"
				title="On screen now"
				fact="Today"
				current
				onOpen={open}
			/>
			<Row icon="FileText" title="It only informs" fact="No press" />
		</Group>
	</Sheet>
);

export const Searched = () => (
	<Sheet>
		<Group>
			<Row
				icon="FileText"
				title="Car insurance 2027"
				line="The insurance covers one more driver."
				find="insur"
				fact="12 May"
				onOpen={open}
			/>
			<Row
				icon="FileText"
				title="Pump tariffs"
				line="What a heat pump costs to run on each tariff."
				find={(text) =>
					[...text.matchAll(/pump|tariff/gi)].map(({ 0: word, index }) => ({
						at: index,
						length: word.length,
					}))
				}
				fact="3 May"
				onOpen={open}
			/>
		</Group>
	</Sheet>
);

export const Opens = () => (
	<Sheet>
		<div>
			<Fold icon="BookOpen" title="Read 14 sources" fact="4 min" weight="quiet">
				<Lines
					lines={["The maker’s handbook", "Two reviews", "Your own notes"]}
				/>
			</Fold>
		</div>
	</Sheet>
);

export const WithControls = () => (
	<Sheet>
		<Group title="Commands">
			<ControlRow icon="Terminal" title="pnpm check" mono fact="2 min" />
			<ControlRow icon="Laptop" title="Laptop" line="Used today at 09:01">
				<ButtonText label="Remove" onAct={open} />
			</ControlRow>
			<ControlRow
				icon="Plug"
				title="Car charger"
				tag={<Tag name="Work" />}
				fact="Not responding"
				tell="bad"
			>
				<Button size="row" label="Try again" onAct={open} />
			</ControlRow>
		</Group>
	</Sheet>
);

export const Choices = () => {
	const [one, setOne] = useState("Ten days");
	const [some, setSome] = useState(["Quiet"]);
	return (
		<Sheet>
			<Group title="One of them">
				<RadioGroup label="One of them" value={one} onChange={setOne}>
					{(getRadioProps) =>
						["Ten days", "One week", "Something else"].map((title, index) => (
							<Choice
								key={title}
								{...getRadioProps(title)}
								title={title}
								detail={index === 2 ? undefined : "About €2,600."}
								fact={
									index === 0 && (
										<span className="text-ink-2 text-small">Recommended</span>
									)
								}
								weight="plain"
							/>
						))
					}
				</RadioGroup>
			</Group>
			<Group title="With a sample to play">
				<RadioGroup<string> label="A voice" value="Alba" onChange={open}>
					{(getRadioProps) =>
						["Alba", "Jean"].map((title) => (
							<Choice
								key={title}
								{...getRadioProps(title)}
								title={title}
								weight="plain"
								beside={
									<ButtonIcon
										icon="Play"
										solid
										label={`Listen to ${title}`}
										place="line"
										onAct={open}
									/>
								}
							/>
						))
					}
				</RadioGroup>
			</Group>
			<Group title="One or more">
				{["The sea close by", "Quiet"].map((title) => (
					<Choice
						key={title}
						type="checkbox"
						title={title}
						weight="plain"
						checked={some.includes(title)}
						onChange={(checked) =>
							setSome(
								checked
									? [...some, title]
									: some.filter((other) => other !== title),
							)
						}
					/>
				))}
			</Group>
		</Sheet>
	);
};

export const Loading = () => (
	<Sheet>
		<LoadingRows rows={4} />
		<LoadingRows title="Needs you" rows={6} />
	</Sheet>
);

export const Failed = () => (
	<Sheet>
		<Group title="Needs you">
			<RowFailed title="What needs you did not load" onRetry={open} />
		</Group>
	</Sheet>
);

export const Nothing = () => (
	<Sheet>
		<Group title="Notes">
			<Empty>No notes yet.</Empty>
			<Under>What you write here is read by every agent.</Under>
		</Group>
		<Note
			icon="CloudAlert"
			title="The server does not answer"
			acts={<Button narrow label="Try again" onAct={open} />}
		>
			<p>It reconnects by itself. This is how things were at 08:52.</p>
		</Note>
		<ActionsInline>
			<Button narrow label="Show more" onAct={open} />
		</ActionsInline>
	</Sheet>
);
