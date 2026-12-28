import { TextLink } from "@slotform/react-ui/components/text-link";
import type { ReactNode } from "react";
import { refuseLate, Sheet, wait } from "./sheet.tsx";

export default {
	title: "Components/Text link",
	parameters: { layout: "fullscreen" },
};

const Line = ({ children }: { children: ReactNode }) => (
	<Sheet>
		<p className="text-pretty text-body text-ink-2">{children}</p>
	</Sheet>
);

export const Usual = () => (
	<Line>
		<TextLink label="Tidewater" href="/" />
		{", season 2, episode 3, 52 min. In your library since yesterday."}
	</Line>
);

export const Acts = () => (
	<Line>
		{"The plan changed after "}
		<TextLink label="the talk" onAct={() => {}} />
		{" of last week."}
	</Line>
);

export const Waiting = () => (
	<Line>
		{"Press "}
		<TextLink label="this one" onAct={wait} />
		{", and it waits for its answer."}
	</Line>
);

export const Refused = () => (
	<Line>
		{"Press "}
		<TextLink label="this one" onAct={refuseLate} />
		{", and it fails."}
	</Line>
);

export const Blocked = () => (
	<Line>
		{"It is all in "}
		<TextLink
			label="the report"
			href="/"
			blocked="The report is being written."
		/>
		.
	</Line>
);
